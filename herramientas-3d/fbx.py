import struct,zlib,numpy as np
def load(p):
    d=open(p,'rb').read();ver=struct.unpack_from('<I',d,23)[0];big=ver>=7500;H=25 if big else 13
    def node(o):
        e,n,pl=struct.unpack_from('<QQQ' if big else '<III',d,o);o+=H-1;ln=d[o];nm=d[o+1:o+1+ln].decode('latin1');o+=1+ln
        if not e:return None,o
        ps=[];q=o
        for _ in range(n):
            t=chr(d[q]);q+=1
            if t in 'YCILFD':
                f={'Y':'<h','C':'<b','I':'<i','L':'<q','F':'<f','D':'<d'}[t];ps.append(struct.unpack_from(f,d,q)[0]);q+=struct.calcsize(f)
            elif t in 'SR':
                l=struct.unpack_from('<I',d,q)[0];ps.append(d[q+4:q+4+l]);q+=4+l
            else:
                c,en,cl=struct.unpack_from('<III',d,q);q+=12;b=d[q:q+cl];q+=cl;b=zlib.decompress(b) if en else b
                ps.append(np.frombuffer(b,{'i':'<i4','l':'<i8','f':'<f4','d':'<f8','b':'b'}[t]))
        q=o+pl;ch=[]
        while q<e:
            c,q2=node(q)
            if c is None:q=q2;break
            ch.append(c);q=q2
        return (nm,ps,ch,e),e
    o=27;r=[]
    while o<len(d)-200:
        c,o=node(o)
        if c is None:break
        r.append(c)
    return ver,r
