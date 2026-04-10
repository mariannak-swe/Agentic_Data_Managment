# Fabric POC Table Notebook (PySpark)
# Purpose: create a simple POC table in LakehouseCodex

spark.sql("""
CREATE TABLE IF NOT EXISTS poc_table (
  id INT,
  name STRING,
  created_at TIMESTAMP
)
USING DELTA
""")

spark.sql("""
INSERT INTO poc_table VALUES (1, 'hello', current_timestamp())
""")

print("poc_table created and seeded")
