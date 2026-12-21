// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title KaryaRegistry
/// @notice Mencatat sidik digital (hash) karya beserta waktu blok. Pencatatan pertama selalu menang
///         dan tidak pernah ditimpa. Kontrak sengaja tidak upgradeable.
contract KaryaRegistry is AccessControl {
    struct Record {
        uint64 timestamp;
        address registrant;
        bytes32 ownerRef;
    }

    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    mapping(bytes32 => Record) private _records;

    event Registered(bytes32 indexed hash, address indexed registrant, bytes32 indexed ownerRef, uint64 timestamp);
    event AlreadyRegistered(bytes32 indexed hash);

    error AlreadyRegisteredError(bytes32 hash);
    error ZeroHash();
    error LengthMismatch();

    constructor(address admin, address relayer) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(RELAYER_ROLE, relayer);
    }

    /// @notice Pencatatan langsung oleh siapa saja (jalur wallet).
    function register(bytes32 hash, bytes32 ownerRef) external {
        if (hash == bytes32(0)) revert ZeroHash();
        if (_records[hash].timestamp != 0) revert AlreadyRegisteredError(hash);
        _store(hash, ownerRef);
    }

    /// @notice Pencatatan massal oleh relayer situs. Hash yang sudah ada atau nol dilewati.
    function registerBatch(bytes32[] calldata hashes, bytes32[] calldata ownerRefs) external onlyRole(RELAYER_ROLE) {
        if (hashes.length != ownerRefs.length) revert LengthMismatch();
        for (uint256 i = 0; i < hashes.length; ++i) {
            bytes32 hash = hashes[i];
            if (hash == bytes32(0) || _records[hash].timestamp != 0) {
                emit AlreadyRegistered(hash);
                continue;
            }
            _store(hash, ownerRefs[i]);
        }
    }

    /// @notice timestamp 0 berarti belum pernah tercatat.
    function get(bytes32 hash) external view returns (Record memory) {
        return _records[hash];
    }

    function _store(bytes32 hash, bytes32 ownerRef) private {
        uint64 ts = uint64(block.timestamp);
        _records[hash] = Record(ts, msg.sender, ownerRef);
        emit Registered(hash, msg.sender, ownerRef, ts);
    }
}
