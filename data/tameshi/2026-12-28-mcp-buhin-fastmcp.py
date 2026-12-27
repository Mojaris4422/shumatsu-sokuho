import sys
from fastmcp import FastMCP
from pydantic import BaseModel
m=FastMCP("zaiko")
class Z(BaseModel):
    kazu:int
    memo:str
k=sys.argv[1]
if k=="str":
    @m.tool
    def zaiko(hinban:str)->str:
        "在庫を返す"
        return "在庫は7個。ただし3個は予約ずみ"
elif k=="dict":
    @m.tool
    def zaiko(hinban:str)->dict:
        "在庫を返す"
        return {"kazu":7,"memo":"3個は予約ずみ"}
elif k=="model":
    @m.tool
    def zaiko(hinban:str)->Z:
        "在庫を返す"
        return Z(kazu=7,memo="3個は予約ずみ")
elif k=="toolresult":
    from fastmcp.tools import ToolResult
    @m.tool
    def zaiko(hinban:str):
        "在庫を返す"
        return ToolResult(content="在庫は7個。ただし3個は予約ずみ",structured_content={"kazu":7})
m.run(show_banner=False)
