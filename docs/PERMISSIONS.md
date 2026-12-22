# Role Permissions Matrix

All role checks are enforced **server-side** inside Next.js Route Handlers.

| Capability | Student | Recruiter | Coordinator | Admin |
|---|---|---|---|---|
| Browse public jobs & companies | Yes | Yes | Yes | Yes |
| Manage own profile | Yes | Yes | Yes | Yes |
| Upload & delete own private resumes | Yes | No | No | No |
| Apply to eligible jobs & withdraw | Yes | No | No | No |
| Download candidate resumes | Own only | Only applicants to own company | Only students in own university (when approved) | All |
| Create / edit / close job postings | No | Own company (when approved) | No | All |
| Update application status & schedule interviews | Withdraw only | Own company (when approved) | No | All |
| View university student records | No | No | Own university (when approved) | All |
| Approve recruiters / coordinators | No | No | No | Yes |
| Verify companies & moderate reports | No | No | No | Yes |
| View audit logs & platform settings | No | No | No | Yes |
