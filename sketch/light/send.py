import tarfile, io, base64, os
q = io.BytesIO(); t = tarfile.open(fileobj=q, mode='w:gz'); t.add('/tmp/out', arcname='out'); t.close(); s = base64.b64encode(q.getvalue()).decode(); print('BYTES', len(s))
for k in range(0, len(s), 8000): print('TAR', s[k:k + 8000])
