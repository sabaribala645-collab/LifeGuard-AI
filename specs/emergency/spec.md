# Emergency information

Requirement REQ-EMR-001.

Store contact and user-provided insurance information in an access-controlled card.

**Acceptance observation.** Verify grant, revocation and viewer restrictions before enabling sharing.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

A card contains the name, phone number and relationship of a contact. Insurance information, user-provided medical details and notes are optional. Only the owner edits, deletes or manages the card’s grants. The owner grants or revokes access for one named workspace member at a time. Members who can read a card gain no editing or onward-sharing controls. Emergency cards have no public preview.
