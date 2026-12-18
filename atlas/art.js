// Parametric surfaces, sampled as families of closed growing curves.
export function paint(canvas, shape = 0, hero = false) {
  const ctx = canvas.getContext("2d");
  const W = (canvas.width = hero ? 1240 : 680),
    H = (canvas.height = hero ? 960 : 380);
  ctx.translate(W / 2, H / 2);
  const size = hero ? 313 : 120;
  ctx.scale(size, size);
  ctx.rotate([-0.45, 0.45, -0.58, 0.36, 0.15, -0.3][shape % 6]);
  const tau = Math.PI * 2;
  for (let j = 0; j <= 155; j++) {
    const u = j / 155,
      a = u * tau;
    ctx.beginPath();
    for (let k = 0; k <= 180; k++) {
      const b = (k * tau) / 180,
        { cos: C, sin: S } = Math;
      let x, y;
      switch (shape % 6) {
        case 0: {
          const r = 0.89 + 0.355 * C(b) + 0.19 * C(3 * a + b);
          x = r * C(a) + 0.11 * S(b);
          y = r * S(a) * 0.74 + 0.39 * S(b) + 0.25 * C(a * 3);
          break;
        }
        case 1:
          x = 0.9 * C(b) + 0.44 * C(a);
          y = 0.34 * S(b) + 0.78 * S(a) + 0.28 * C(b * 2 + a);
          break;
        case 2:
          x = (0.85 + 0.36 * C(b)) * C(a);
          y = (0.85 + 0.36 * C(b)) * S(a) * 0.68 + 0.46 * S(b + a * 2);
          break;
        case 3:
          x = 0.48 * C(b) + 1.55 * u - 0.76;
          y = 0.88 * S(b) + 0.32 * C(3 * b + a) + 0.15 * S(a);
          break;
        case 4:
          x = 1.13 * C(b) * C(a) - 0.31 * S(b) * S(a);
          y = 0.92 * C(b) * S(a) + 0.5 * S(b) * C(a);
          break;
        default:
          x = 1.04 * C(b) + 0.24 * C(a + b);
          y = 0.36 * S(b) + 0.72 * C(a) + 0.32 * S(2 * b + a);
          break;
      }
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (hero) {
      let h = 248 + 36 * Math.sin(a + 0.7);
      ctx.fillStyle = "hsla(" + h + ",79%,32%,.15)";
      ctx.fill();
      ctx.strokeStyle =
        "hsla(" + h + ",100%," + (68 + 21 * Math.sin(a * 3)) + "%,.95)";
      ctx.lineWidth = 0.0043;
    } else {
      ctx.fillStyle = "rgba(6,14,30,.026)";
      ctx.fill();
      ctx.strokeStyle = "rgba(10,18,35,.76)";
      ctx.lineWidth = 0.006;
    }
    ctx.stroke();
  }
}
