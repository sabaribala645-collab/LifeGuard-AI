# Family workspaces

Requirement REQ-FAM-001.

Invite a member, share one authorized responsibility and revoke access.

**Acceptance observation.** Verify personal and private document records stay inaccessible.

Test the normal entry point with a new user and a separate workspace. Record relevant object IDs, actor, expected persisted change and actual outcome using synthetic data. See docs/requirements/requirements-traceability-matrix.md for implementation evidence.

A dependent profile has a name and relationship. The creator explicitly selects family visibility. Profile readers see only linked obligations visible to them. Revoking profile sharing takes effect on the next read. Removing a profile removes its links and preserves the underlying responsibilities. Membership revocation also clears explicit document and emergency access, active assignment and switches affected sessions back to their personal workspace.

Create a family workspace or join one with a single-use code tied to an email address. The workspace owner or an administrator creates an invitation in the Family screen and passes the code privately to the invited person. An administrator can manage members and viewers. The owner also manages administrators. Members can leave a family workspace and return to their personal workspace.

Family profiles can represent dependents and link selected responsibilities. Grant document and emergency card access separately. The two-browser-context journey in `frontend/e2e/vault-family.spec.ts` exercises invitation, joining, private card creation, consent, reading and revocation using two distinct authenticated accounts.
