const { scrypt, timingSafeEqual } = require("node:crypto");

// 只存校验值，不存密码原文（仓库是公开的）。故意算得慢，猜一次要几百毫秒。
// 换密码：重新生成 salt 和 hash（scrypt，参数同下）。
const LOCK = {
  salt: "55545620918d1caa8b912407d8a0b7e7",
  hash: "f5cd44a30fd060e2b90048f66c928ea26a89e49290355fb93ea8cbe03d440913",
};
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 };

/** 进门的锁：对过一次就一直开着，直到关掉程序 */
function createLock({ salt, hash } = LOCK) {
  const expected = Buffer.from(hash, "hex");
  let open = false;
  let queue = Promise.resolve();
  const check = (code) => new Promise((resolve) => {
    scrypt(code, Buffer.from(salt, "hex"), expected.length, COST, (error, key) => resolve(!error && timingSafeEqual(key, expected)));
  });
  return {
    get open() { return open; },
    /** 一次只对一个，后来的排队 */
    tryCode(code) {
      queue = queue.then(async () => {
        if (!open && typeof code === "string" && /^\d{6}$/.test(code)) open = await check(code);
        return open;
      });
      return queue;
    },
  };
}

module.exports = { createLock, COST };
