// Rodar: node --experimental-strip-types --no-warnings src/lib/clientIp.test.mjs
import assert from "node:assert/strict";
import { rateLimitIp } from "./clientIp.ts";

const same = (a, b) => assert.equal(rateLimitIp(a), rateLimitIp(b), `${a} e ${b}: mesmo limite`);
const differ = (a, b) => assert.notEqual(rateLimitIp(a), rateLimitIp(b), `${a} e ${b}: limites separados`);

assert.equal(rateLimitIp("198.51.100.1"), "198.51.100.1");
assert.equal(rateLimitIp(""), "");
assert.equal(rateLimitIp("lixo"), "lixo");
assert.equal(rateLimitIp("2001:db8:1:2:a:b:c:d"), "2001:db8:1:2::/64");

same("2001:db8:1:2::a", "2001:db8:1:2:ffff:ffff:ffff:ffff");
same("2001:DB8:0001:0002::a", "2001:db8:1:2::b"); // maiúsculas e zeros à esquerda
same("2001:db8::1", "2001:db8:0:0:1::"); // "::" cobrindo parte do prefixo
differ("2001:db8:1:2::a", "2001:db8:1:3::a");
differ("2001:db8::1", "2001:db8:0:1::1");
differ("1::2:3:4:5:1.2.3.4", "1::3:3:4:5:1.2.3.4"); // IPv4 no fim, prefixo depois do "::"
differ("::ffff:198.51.100.1", "::ffff:198.51.100.2"); // IPv4 mapeado não cai num /64 comum
same("fe80::1%eth0", "fe80::2");

console.log("clientIp: ok");
