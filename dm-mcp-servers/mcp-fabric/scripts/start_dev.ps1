$env:NODE_OPTIONS = "--use-bundled-ca"
$env:NODE_EXTRA_CA_CERTS = "C:\certs\zscaler-root-ca.pem"
$env:DOTENV_CONFIG_PATH = "C:\Users\marianna.karniouchin\Desktop\MK\Codex\dm-mcp-servers\mcp-fabric\.env.dev"
node "C:\Users\marianna.karniouchin\Desktop\MK\Codex\dm-mcp-servers\mcp-fabric\src\server_dev.js"
