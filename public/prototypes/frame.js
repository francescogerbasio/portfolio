// Fits the phone to the window and tells its dialog where the phone is. Sizes: frame.css.
{
  const app = document.querySelector('#app');
  const fit = () => {
    const k = Math.min(1, (innerHeight - 48) / 874);
    app.style.setProperty('--k', k);
    const r = app.getBoundingClientRect();
    app.style.setProperty('--b', `${(innerHeight - r.bottom) / k}px`); app.style.setProperty('--l', `${r.left / k}px`);
  };
  addEventListener('resize', fit); new ResizeObserver(fit).observe(document.querySelector('#demo')); fit();
}
