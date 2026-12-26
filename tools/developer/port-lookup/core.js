(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["port-lookup"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const PORTS = [
    [20,'TCP','FTP-Data','FTP data transfer'],[21,'TCP','FTP','FTP control'],[22,'TCP','SSH','Secure Shell / SFTP / SCP'],
    [23,'TCP','Telnet','Unencrypted remote terminal'],[25,'TCP','SMTP','Mail relay / submission'],[53,'TCP/UDP','DNS','Domain Name System'],
    [67,'UDP','DHCP','DHCP server'],[68,'UDP','DHCP','DHCP client'],[69,'UDP','TFTP','Trivial File Transfer Protocol'],
    [80,'TCP','HTTP','Hypertext Transfer Protocol'],[88,'TCP/UDP','Kerberos','Kerberos authentication'],[110,'TCP','POP3','Post Office Protocol v3'],
    [123,'UDP','NTP','Network Time Protocol'],[137,'UDP','NetBIOS-NS','NetBIOS name service'],[139,'TCP','NetBIOS-SSN','NetBIOS session service'],
    [143,'TCP','IMAP','Internet Message Access Protocol'],[161,'UDP','SNMP','Simple Network Management Protocol'],[162,'UDP','SNMP-Trap','SNMP trap notifications'],
    [179,'TCP','BGP','Border Gateway Protocol'],[389,'TCP/UDP','LDAP','Lightweight Directory Access Protocol'],[443,'TCP/UDP','HTTPS','HTTP over TLS / QUIC (HTTP/3)'],
    [445,'TCP','SMB','Server Message Block / CIFS'],[465,'TCP','SMTPS','Implicit TLS SMTP submission'],[500,'UDP','IKE','IPsec IKE key exchange'],
    [514,'UDP','Syslog','System logging'],[587,'TCP','Submission','Authenticated SMTP submission'],[636,'TCP','LDAPS','LDAP over TLS'],
    [853,'TCP/UDP','DoT/DoQ','DNS over TLS / QUIC'],[873,'TCP','rsync','File synchronization'],[993,'TCP','IMAPS','IMAP over TLS'],
    [995,'TCP','POP3S','POP3 over TLS'],[1080,'TCP','SOCKS','SOCKS4/5 proxy'],[1194,'UDP/TCP','OpenVPN','OpenVPN tunnel'],
    [1433,'TCP','MSSQL','Microsoft SQL Server'],[1521,'TCP','Oracle','Oracle DB listener'],[1883,'TCP','MQTT','MQTT broker (plaintext)'],
    [2049,'TCP/UDP','NFS','Network File System'],[2375,'TCP','Docker','Docker Engine REST (plaintext)'],[2376,'TCP','Docker-TLS','Docker Engine REST (TLS)'],
    [3000,'TCP','Dev-HTTP','Common local web dev server'],[3306,'TCP','MySQL','MySQL / MariaDB'],[3389,'TCP/UDP','RDP','Remote Desktop Protocol'],
    [5000,'TCP','Registry/Dev','Container registry / dev server'],[5432,'TCP','PostgreSQL','PostgreSQL database'],[5672,'TCP','AMQP','RabbitMQ / AMQP'],
    [5900,'TCP','VNC','Virtual Network Computing'],[6379,'TCP','Redis','Redis key-value store'],[6443,'TCP','Kubernetes','Kubernetes API server'],
    [8080,'TCP','HTTP-Alt','Alternate HTTP / proxy'],[8443,'TCP','HTTPS-Alt','Alternate HTTPS'],[8883,'TCP','MQTTS','MQTT over TLS'],
    [9090,'TCP','Prometheus','Prometheus metrics UI'],[9200,'TCP','Elasticsearch','Elasticsearch HTTP API'],[11211,'TCP/UDP','Memcached','Memcached object cache'],
    [27017,'TCP','MongoDB','MongoDB database'],[51820,'UDP','WireGuard','WireGuard VPN']
  ].map(([port, protocol, service, description]) => ({ port, protocol, service, description }));
  function rangeOf(p) { return p <= 1023 ? 'System / Well-Known (0–1023)' : p <= 49151 ? 'Registered (1024–49151)' : 'Dynamic / Ephemeral (49152–65535)'; }
  function lookupPort(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 1,024 byte limit.');
    const q = query.trim();
    if (!q) return PORTS;
    if (/^\d+$/.test(q)) {
      const n = Number(q);
      if (!Number.isInteger(n) || n < 0 || n > 65535) throw new Error('Port number must be between 0 and 65535.');
      const exact = PORTS.filter(p => p.port === n);
      return exact.length ? exact : [{ port: n, protocol: '—', service: 'Unlisted', description: rangeOf(n) }];
    }
    const low = q.toLowerCase();
    const hits = PORTS.filter(p => `${p.port} ${p.protocol} ${p.service} ${p.description}`.toLowerCase().includes(low));
    if (!hits.length) throw new Error(`No known port matches "${q}".`);
    return hits;
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'All ports' ? PORTS : lookupPort(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['PORT   PROTO    SERVICE       DESCRIPTION', ...rows.map(r => `${String(r.port).padStart(5)}  ${r.protocol.padEnd(7)}  ${r.service.padEnd(12)}  ${r.description}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, PORTS, lookupPort, run, panelConfig: {
    sample: '5432', modes: ['Lookup', 'All ports', 'JSON'], code: true,
    placeholder: 'Enter port number (443, 5432) or service (ssh, redis, tls)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
