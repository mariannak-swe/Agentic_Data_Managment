# Fabric Logging Notebook (PySpark)
# Purpose: write MCP run logs into mcp_run_log table in LakehouseCodex

import json
from pyspark.sql import Row

payload = dbutils.widgets.get("payload")
if not payload:
    raise ValueError("Missing payload parameter")

record = json.loads(payload)

row = Row(**record)
df = spark.createDataFrame([row])

df.write.format("delta").mode("append").saveAsTable("mcp_run_log")

print("logged")
