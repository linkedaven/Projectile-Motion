# Projectile Motion Simulator

Compare how a projectile flies with no drag, linear drag and quadratic drag. All three launch together, so you can see how air resistance changes range, height and flight time.

It comes in two versions: a **web app** (Next.js, React, TypeScript) and a **Python desktop app** (Matplotlib).

![Python version of the projectile motion simulator](assets/demo.gif)

*Python version: u = 20 m/s, θ = 45°.*

## Features

- Animated trajectories for all three drag models
- Height vs time and speed vs time plots
- Range, maximum height and flight time for each model
- Adjustable launch speed, angle and drag values
- Play and pause
- Web app: sliders and four quick setups (Baseline, Heavy drag, Long lob, Low & fast)

## Run the web app

Needs Node.js 20.9 or newer and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Then open http://localhost:3000.

## Run the Python app

Needs Python 3.9 or newer.

```bash
pip install -r requirements.txt
python projectile.py
```

Enter new values and click **Run**. Numba speeds up the quadratic drag calculation, and the script still works without it.

## Parameters

| Symbol | Meaning | Default | Web app range |
|---|---|---|---|
| u | Launch speed (m/s) | 20 | 5 to 60 |
| θ | Launch angle (degrees) | 45 | 5 to 85 |
| τ | Linear drag time constant (s) | 2 | 0.2 to 10 |
| k | Quadratic drag coefficient (1/m) | 0.02 | 0.001 to 0.2 |

A smaller τ or a larger k means stronger drag. Gravity is fixed at g = 9.8 m/s².

## Physics

The projectile starts at the origin with velocity components $v_{x0} = u\cos\theta$ and $v_{y0} = u\sin\theta$.

**No drag** (exact solution)

$$x(t) = v_{x0}t, \qquad y(t) = v_{y0}t - \tfrac{1}{2}gt^2$$

**Linear drag** (exact solution)

$$x(t) = v_{x0}\tau\left(1 - e^{-t/\tau}\right)$$

$$y(t) = \tau\left(v_{y0} + g\tau\right)\left(1 - e^{-t/\tau}\right) - g\tau t$$

The landing time is found numerically.

**Quadratic drag** (numerical solution)

$$\ddot{x} = -kv\dot{x}, \qquad \ddot{y} = -g - kv\dot{y}, \qquad v = \sqrt{\dot{x}^2 + \dot{y}^2}$$

The Python app uses SciPy's `DOP853` solver. The web app uses fourth-order Runge-Kutta (RK4).

## Project structure

| Path | Contents |
|---|---|
| `projectile.py` | Python app |
| `app/` | Web page, layout and styles |
| `components/` | Controls, plots and results |
| `lib/physics.ts` | Web app physics |

## License

MIT, see [LICENSE](LICENSE).
