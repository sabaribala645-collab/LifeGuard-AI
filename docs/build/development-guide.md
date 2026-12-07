# Development guide

Start from README.md and use a separate workspace for synthetic experiments. Keep environment overrides outside source. Query /api/openapi.json to obtain schemas. Use python scripts/manage.py migrate after pulling revisions and restart both API and worker after changing domain models. The Next dev server watches frontend source. Run python scripts/manage.py test and a headless browser journey for changed features. Record the requirement, affected data, migration head and verification result in the traceability matrix and status.
