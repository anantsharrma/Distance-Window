"""Local-only launcher, with browser startup after the port is accepting connections."""
import argparse, socket, threading, time, webbrowser
import uvicorn

def open_when_ready(port):
    for _ in range(100):
        try:
            with socket.create_connection(('127.0.0.1',port),timeout=.2):pass
            webbrowser.open(f'http://127.0.0.1:{port}/?build=1.5');return
        except OSError:time.sleep(.1)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--host',default='127.0.0.1');p.add_argument('--port',type=int,default=8315);p.add_argument('--open-browser',action='store_true');a=p.parse_args()
    # Reserve the socket first so an old server cannot silently be opened.
    sock=socket.socket();sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
    try:sock.bind((a.host,a.port));sock.listen(128)
    except OSError as e:raise SystemExit(f'Port {a.port} is unavailable: {e}. Close the old server first.')
    if a.open_browser:threading.Thread(target=open_when_ready,args=(a.port,),daemon=True).start()
    uvicorn.Server(uvicorn.Config('src.main:app',host=a.host,port=a.port)).run(sockets=[sock])
