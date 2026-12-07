from alembic import context
from sqlalchemy import engine_from_config, pool

from backend.api.core import Base, database_url
from backend.api import ai_providers, care, engine_models, vault  # register product tables

url = database_url()
options = dict(target_metadata=Base.metadata, compare_type=True)
if context.is_offline_mode():
    context.configure(url=url, literal_binds=True, **options)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = engine_from_config({"sqlalchemy.url": url}, prefix="sqlalchemy.", poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection, **options)
        with context.begin_transaction():
            context.run_migrations()
