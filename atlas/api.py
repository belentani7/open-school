"""Servicio local de Atlas. Solo biblioteca estándar de Python 3.11+."""
import ast
import json
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit, parse_qs

catalog = json.loads(Path(__file__).with_name('catalog.json').read_text(encoding='utf8'))

def review(code):
    findings = []
    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return [{'line': exc.lineno, 'message': exc.msg}]
    for node in ast.walk(tree):
        msg = None
        if isinstance(node, ast.ExceptHandler) and not node.type:
            msg = 'Captura excepciones específicas.'
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in ('exec','eval'):
            msg = 'Evita ejecutar texto como código.'
        elif isinstance(node, ast.ImportFrom) and any(a.name == '*' for a in node.names):
            msg = 'Importa nombres explícitos.'
        elif isinstance(node, (ast.FunctionDef,ast.AsyncFunctionDef)):
            if any(isinstance(v,(ast.List,ast.Dict,ast.Set)) for v in node.args.defaults+node.args.kw_defaults):
                msg = 'Evita valores mutables por defecto.'
        if msg:
            findings.append({'line':node.lineno, 'message':msg})
    return sorted(findings,key=lambda f:f['line'])

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def reply(self,status,result):
        data=json.dumps(result,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        url=urlsplit(self.path)
        if url.path!='/api/materiales':
            return self.reply(404,{})
        q=parse_qs(url.query).get('q',[''])[0].casefold()
        self.reply(200,[x for x in catalog if q in x['title'].casefold()])
    def do_POST(self):
        if self.path!='/api/review':
            return self.reply(404,{})
        if self.headers.get_content_type()!='application/json':
            return self.reply(415,{})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=32768:
                return self.reply(413,{})
            code=json.loads(self.rfile.read(n))['code']
            if not isinstance(code,str):
                raise ValueError()
            result=review(code)
        except (ValueError,TypeError,KeyError,RecursionError,OverflowError):
            return self.reply(400,{'error':'Entrada inválida'})
        self.reply(200,{'findings':result})

if __name__=='__main__':
    HTTPServer(('127.0.0.1',8787),Handler).serve_forever()
