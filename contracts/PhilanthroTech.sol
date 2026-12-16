// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PhilanthroTech
 * @notice Donation tracking with verified NGOs, escrowed funds and milestone-based release.
 *
 *  Flow: NGO registers -> verifier approves -> NGO creates a campaign with milestones ->
 *        donors donate (funds are held in this contract) -> NGO submits proof for a milestone ->
 *        verifier approves -> that milestone's instalment is released to the NGO.
 *
 *  Every step is stored on-chain (and emitted as an event), so the history cannot be quietly edited.
 *  Personal data is NOT stored on-chain; proofs are referenced by URI + content hash.
 */
contract PhilanthroTech is AccessControl, ReentrancyGuard {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    uint256 public constant MAX_MILESTONES = 10;

    enum NgoStatus { None, Pending, Verified, Rejected }
    enum MilestoneStatus { Pending, Submitted, Approved, Rejected }

    struct Ngo {
        address wallet;
        string name;
        string regNo;
        string description;
        NgoStatus status;
        uint64 registeredAt;
        uint32 approved;   // milestones approved
        uint32 rejected;   // proofs rejected
        uint32 campaigns;
        uint256 totalReleased;
    }

    struct Milestone {
        string title;
        uint256 amount;
        MilestoneStatus status;
        string proofURI;
        bytes32 proofHash;
        string note;        // NGO note submitted with the proof
        string reviewNote;  // verifier note
        uint64 submittedAt;
        uint64 reviewedAt;
        uint32 attempts;
    }

    struct Campaign {
        uint256 id;
        address ngo;
        string title;
        string description;
        string category;
        uint256 target;
        uint256 raised;
        uint256 released;
        uint64 createdAt;
        bool completed;
        uint32 milestoneCount;
        uint32 donationCount;
    }

    struct Donation {
        uint256 id;
        uint256 campaignId;
        address donor;
        uint256 amount;
        uint64 timestamp;
    }

    mapping(address => Ngo) private _ngos;
    address[] private _ngoList;

    Campaign[] private _campaigns;
    mapping(uint256 => Milestone[]) private _milestones;
    mapping(address => uint256[]) private _ngoCampaignIds;

    Donation[] private _donations;
    mapping(uint256 => uint256[]) private _campaignDonationIds;
    mapping(address => uint256[]) private _donorDonationIds;

    uint256 public totalRaised;
    uint256 public totalReleased;

    event NgoRegistered(address indexed ngo, string name);
    event NgoReviewed(address indexed ngo, bool approved, address indexed reviewer);
    event CampaignCreated(uint256 indexed campaignId, address indexed ngo, uint256 target, uint256 milestones);
    event DonationReceived(uint256 indexed donationId, uint256 indexed campaignId, address indexed donor, uint256 amount);
    event ProofSubmitted(uint256 indexed campaignId, uint256 indexed milestoneIndex, address indexed ngo, string proofURI, bytes32 proofHash);
    event MilestoneReviewed(uint256 indexed campaignId, uint256 indexed milestoneIndex, bool approved, address indexed reviewer);
    event FundsReleased(uint256 indexed campaignId, uint256 indexed milestoneIndex, address indexed ngo, uint256 amount);
    event CampaignCompleted(uint256 indexed campaignId);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
    }

    // ---------------------------------------------------------------- NGOs

    function registerNgo(string calldata name, string calldata regNo, string calldata description) external {
        NgoStatus current = _ngos[msg.sender].status;
        require(current == NgoStatus.None || current == NgoStatus.Rejected, "Already registered");
        require(bytes(name).length > 0 && bytes(name).length <= 80, "Name required (max 80 chars)");
        require(bytes(regNo).length > 0 && bytes(regNo).length <= 40, "Registration number required");
        require(bytes(description).length <= 400, "Description too long");

        Ngo storage n = _ngos[msg.sender];
        if (current == NgoStatus.None) _ngoList.push(msg.sender);
        n.wallet = msg.sender;
        n.name = name;
        n.regNo = regNo;
        n.description = description;
        n.status = NgoStatus.Pending;
        n.registeredAt = uint64(block.timestamp);
        emit NgoRegistered(msg.sender, name);
    }

    function reviewNgo(address ngo, bool approve) external onlyRole(VERIFIER_ROLE) {
        Ngo storage n = _ngos[ngo];
        require(n.status == NgoStatus.Pending, "NGO is not pending");
        n.status = approve ? NgoStatus.Verified : NgoStatus.Rejected;
        emit NgoReviewed(ngo, approve, msg.sender);
    }

    /// @notice Trust score 0-100. Verified NGOs start at 50, +10 per approved milestone, -10 per rejected proof.
    function trustScore(address ngo) public view returns (uint256) {
        Ngo storage n = _ngos[ngo];
        if (n.status != NgoStatus.Verified) return 0;
        int256 score = 50 + int256(uint256(n.approved)) * 10 - int256(uint256(n.rejected)) * 10;
        if (score < 0) return 0;
        if (score > 100) return 100;
        return uint256(score);
    }

    // ---------------------------------------------------------------- Campaigns

    function createCampaign(
        string calldata title,
        string calldata description,
        string calldata category,
        string[] calldata milestoneTitles,
        uint256[] calldata milestoneAmounts
    ) external returns (uint256 id) {
        require(_ngos[msg.sender].status == NgoStatus.Verified, "Only verified NGOs can create campaigns");
        require(bytes(title).length > 0 && bytes(title).length <= 100, "Title required (max 100 chars)");
        require(bytes(description).length <= 600, "Description too long");
        uint256 count = milestoneTitles.length;
        require(count > 0 && count <= MAX_MILESTONES, "1 to 10 milestones required");
        require(count == milestoneAmounts.length, "Milestone arrays differ in length");

        id = _campaigns.length;
        uint256 target;
        for (uint256 i = 0; i < count; i++) {
            require(milestoneAmounts[i] > 0, "Milestone amount must be > 0");
            require(bytes(milestoneTitles[i]).length > 0, "Milestone title required");
            target += milestoneAmounts[i];
            Milestone storage m = _milestones[id].push();
            m.title = milestoneTitles[i];
            m.amount = milestoneAmounts[i];
        }

        _campaigns.push(
            Campaign({
                id: id,
                ngo: msg.sender,
                title: title,
                description: description,
                category: category,
                target: target,
                raised: 0,
                released: 0,
                createdAt: uint64(block.timestamp),
                completed: false,
                milestoneCount: uint32(count),
                donationCount: 0
            })
        );
        _ngoCampaignIds[msg.sender].push(id);
        _ngos[msg.sender].campaigns += 1;
        emit CampaignCreated(id, msg.sender, target, count);
    }

    // ---------------------------------------------------------------- Donations

    function donate(uint256 campaignId) external payable nonReentrant returns (uint256 donationId) {
        require(campaignId < _campaigns.length, "Campaign not found");
        Campaign storage c = _campaigns[campaignId];
        require(!c.completed, "Campaign completed");
        require(msg.value > 0, "Donation must be > 0");
        require(c.raised + msg.value <= c.target, "Exceeds campaign target");

        c.raised += msg.value;
        c.donationCount += 1;
        totalRaised += msg.value;

        donationId = _donations.length;
        _donations.push(
            Donation({id: donationId, campaignId: campaignId, donor: msg.sender, amount: msg.value, timestamp: uint64(block.timestamp)})
        );
        _campaignDonationIds[campaignId].push(donationId);
        _donorDonationIds[msg.sender].push(donationId);
        emit DonationReceived(donationId, campaignId, msg.sender, msg.value);
    }

    // ---------------------------------------------------------------- Milestones

    function submitProof(
        uint256 campaignId,
        uint256 index,
        string calldata proofURI,
        bytes32 proofHash,
        string calldata note
    ) external {
        require(campaignId < _campaigns.length, "Campaign not found");
        Campaign storage c = _campaigns[campaignId];
        require(c.ngo == msg.sender, "Only the campaign NGO");
        require(index < c.milestoneCount, "Milestone not found");
        require(bytes(proofURI).length > 0 && proofHash != bytes32(0), "Proof required");
        require(bytes(note).length <= 400, "Note too long");

        Milestone storage m = _milestones[campaignId][index];
        require(m.status == MilestoneStatus.Pending || m.status == MilestoneStatus.Rejected, "Not open for proof");
        if (index > 0) {
            require(_milestones[campaignId][index - 1].status == MilestoneStatus.Approved, "Previous milestone not approved");
        }

        m.status = MilestoneStatus.Submitted;
        m.proofURI = proofURI;
        m.proofHash = proofHash;
        m.note = note;
        m.reviewNote = "";
        m.submittedAt = uint64(block.timestamp);
        m.attempts += 1;
        emit ProofSubmitted(campaignId, index, msg.sender, proofURI, proofHash);
    }

    function reviewMilestone(uint256 campaignId, uint256 index, bool approve, string calldata reviewNote)
        external
        nonReentrant
        onlyRole(VERIFIER_ROLE)
    {
        require(campaignId < _campaigns.length, "Campaign not found");
        Campaign storage c = _campaigns[campaignId];
        require(index < c.milestoneCount, "Milestone not found");
        Milestone storage m = _milestones[campaignId][index];
        require(m.status == MilestoneStatus.Submitted, "No proof to review");
        require(bytes(reviewNote).length <= 400, "Note too long");

        m.reviewNote = reviewNote;
        m.reviewedAt = uint64(block.timestamp);
        Ngo storage n = _ngos[c.ngo];

        if (!approve) {
            m.status = MilestoneStatus.Rejected;
            n.rejected += 1;
            emit MilestoneReviewed(campaignId, index, false, msg.sender);
            return;
        }

        require(c.raised - c.released >= m.amount, "Not enough funds raised yet");

        // effects
        m.status = MilestoneStatus.Approved;
        c.released += m.amount;
        totalReleased += m.amount;
        n.approved += 1;
        n.totalReleased += m.amount;
        emit MilestoneReviewed(campaignId, index, true, msg.sender);
        emit FundsReleased(campaignId, index, c.ngo, m.amount);

        bool done = _allApproved(campaignId, c.milestoneCount);
        if (done) {
            c.completed = true;
            emit CampaignCompleted(campaignId);
        }

        // interaction
        (bool ok, ) = payable(c.ngo).call{value: m.amount}("");
        require(ok, "Transfer failed");
    }

    function _allApproved(uint256 campaignId, uint32 count) private view returns (bool) {
        for (uint256 i = 0; i < count; i++) {
            if (_milestones[campaignId][i].status != MilestoneStatus.Approved) return false;
        }
        return true;
    }

    // ---------------------------------------------------------------- Views

    function campaignCount() external view returns (uint256) { return _campaigns.length; }
    function donationCount() external view returns (uint256) { return _donations.length; }
    function ngoCount() external view returns (uint256) { return _ngoList.length; }

    function getCampaign(uint256 id) external view returns (Campaign memory) {
        require(id < _campaigns.length, "Campaign not found");
        return _campaigns[id];
    }

    function getMilestones(uint256 id) external view returns (Milestone[] memory) {
        require(id < _campaigns.length, "Campaign not found");
        return _milestones[id];
    }

    function getDonation(uint256 id) external view returns (Donation memory) {
        require(id < _donations.length, "Donation not found");
        return _donations[id];
    }

    function getNgo(address ngo) external view returns (Ngo memory) { return _ngos[ngo]; }
    function getNgoList() external view returns (address[] memory) { return _ngoList; }
    function getNgoCampaignIds(address ngo) external view returns (uint256[] memory) { return _ngoCampaignIds[ngo]; }
    function getCampaignDonationIds(uint256 id) external view returns (uint256[] memory) { return _campaignDonationIds[id]; }
    function getDonorDonationIds(address donor) external view returns (uint256[] memory) { return _donorDonationIds[donor]; }
}
