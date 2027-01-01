(() => {
  const printButton = document.querySelector('.print');
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());

  // Decorative signal, drawn locally. It does not represent a measurement.
  const canvas = document.querySelector('.field canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    function curve(t, color, weight) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();
      for(let i=0;i<=480;i++){
        const x = i/480;
        const y = .46 + .05*Math.sin(7*x+3*t)
          + (.115+.19*Math.exp(-Math.pow((x-.6)/.24,2)))*Math.sin(15*x+3*t+.9)*Math.cos(5*x-.65*t);
        ctx.lineTo(x*w,y*h);
      }
      ctx.stroke();
    }
    for(let i=0;i<33;i++)curve(i/32,'rgba(105,210,224,'+(.15+.44*i/32)+')',1);
    curve(.44,'#ffd34b',2);
  }
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
  else addEventListener('resize', draw);
})();
