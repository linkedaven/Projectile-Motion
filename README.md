# Projectile Motion Simulator

An interactive, animated simulator comparing projectile motion under three
different drag models:

- **No drag** — closed-form parabolic trajectory
- **Linear drag** — drag force proportional to velocity (closed-form solution)
- **Quadratic drag** — drag force proportional to velocity squared (solved
  numerically with `scipy.integrate.solve_ivp`)

All three trajectories are animated together against real elapsed time, so
you can see which one lands first, along with live height-vs-time and
speed-vs-time plots and a results table (range, max height, time of flight).

## Features

- Live animated trajectory, height, and speed plots, synced to a shared clock
- Editable initial conditions: launch speed (`u`), launch angle (`theta`),
  linear-drag time constant (`tau`), and quadratic-drag coefficient (`k`)
- Play/Pause control, with the animation holding briefly at the end of each
  flight before looping
- Dark theme UI
- Optional [Numba](https://numba.pydata.org/) JIT-acceleration for the
  quadratic-drag ODE, with automatic fallback to plain Python if Numba isn't
  installed

## Requirements

- Python 3.9+
- See `requirements.txt`

## Setup

```bash
pip install -r requirements.txt
```

## Usage

```bash
python projectile.py
```

Type new values for `u`, `theta`, `tau`, and `k` into the text boxes and
click **Run** to recompute and replay the animation. Click **Pause**/**Play**
to freeze or resume it at any point.

## Physics

With initial conditions `x(0) = 0`, `y(0) = 0`, `vx(0) = u*cos(theta)`,
`vy(0) = u*sin(theta)`:

**No drag** (closed form):

```
x(t) = vx0 * t
y(t) = vy0 * t - 0.5 * g * t^2
```

**Linear drag** (drag force = `-(m/tau) * v`, closed form):

```
x(t) = u*cos(theta) * tau * (1 - exp(-t/tau))
y(t) = tau * (u*sin(theta) + g*tau) * (1 - exp(-t/tau)) - g*tau*t
```

**Quadratic drag** (numerical):

```
x'' = -k * v * x'
y'' = -g - k * v * y'      where v = sqrt(x'^2 + y'^2)
```

## License

MIT — see [LICENSE](LICENSE).
