module.exports = async function (page, shot, url) {
  await page.setViewportSize({ width: 1000, height: 2600 });
  await page.goto(url('sugarshift/tools/prototype/'));
  await page.waitForTimeout(300);
  var dir = process.argv[4];
  for (const id of ['sweets-muted', 'specials', 'board-glow']) {
    await page.locator('#' + id).screenshot({ path: dir + '/' + id + '.png' });
    console.log(id);
  }
};
