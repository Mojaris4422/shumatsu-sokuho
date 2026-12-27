import sys
try:
    from mcp.server.fastmcp import FastMCP as S
except Exception:
    from mcp.server import MCPServer as S
m=S("zaiko")
if sys.argv[1]=="str":
    @m.tool()
    def zaiko(hinban:str)->str:
        "在庫を返す"
        return "在庫は7個。ただし3個は予約ずみ"
else:
    @m.tool()
    def zaiko(hinban:str)->dict:
        "在庫を返す"
        return {"kazu":7,"memo":"3個は予約ずみ"}
m.run()
