import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Certificates {
  caFile: string;
  key: Buffer;
  cert: Buffer;
}

/** Makes a throwaway authority and a certificate of `localhost` signed by it. */
export function makeCertificates(directory: string): Certificates {
  const file = (name: string) => join(directory, name);
  const openssl = (...args: string[]) => execFileSync('openssl', args, { stdio: 'ignore' });
  const newKey = ['-newkey', 'rsa:2048', '-nodes'];

  openssl(
    'req', '-x509', ...newKey, '-days', '1', '-subj', '/CN=test-ca',
    '-keyout', file('ca.key'), '-out', file('ca.pem'),
  );
  openssl(
    'req', ...newKey, '-subj', '/CN=localhost',
    '-keyout', file('server.key'), '-out', file('server.csr'),
  );
  writeFileSync(file('server.ext'), 'subjectAltName=DNS:localhost,IP:127.0.0.1\n');
  openssl(
    'x509', '-req', '-days', '1', '-in', file('server.csr'), '-extfile', file('server.ext'),
    '-CA', file('ca.pem'), '-CAkey', file('ca.key'), '-CAcreateserial', '-out', file('server.pem'),
  );

  return {
    caFile: file('ca.pem'),
    key: readFileSync(file('server.key')),
    cert: readFileSync(file('server.pem')),
  };
}
