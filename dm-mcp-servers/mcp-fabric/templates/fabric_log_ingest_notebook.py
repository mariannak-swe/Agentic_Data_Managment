# Fabric MCP Run Log Ingestion Notebook (PySpark)
# Reads JSONL log files from Lakehouse Files/mcp_run_log and appends to mcp_run_log table

from pyspark.sql.functions import current_timestamp

# Read JSONL logs from Files/mcp_run_log
log_path = "Files/mcp_run_log/*.jsonl"

# If no files exist, this will fail; ensure logs are copied into Files/mcp_run_log

df = spark.read.json(log_path)

df = df.withColumn("ingest_ts", current_timestamp())

df.write.format("delta").mode("append").saveAsTable("mcp_run_log")

print("log ingest completed")
