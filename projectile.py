import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import TextBox, Button
from matplotlib.animation import FuncAnimation
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

g = 9.8  # gravity stays fixed (like g in the pendulum app)

# --- Try to use Numba for a big speedup on the quadratic-drag ODE; fall back if unavailable ---
try:
    from numba import njit
    NUMBA_AVAILABLE = True
except ImportError:
    NUMBA_AVAILABLE = False

def _quad_deriv_py(t, state, k):
    x, y, vx, vy = state
    v = np.hypot(vx, vy)
    return np.array([vx, vy, -k * v * vx, -g - k * v * vy])

if NUMBA_AVAILABLE:
    _quad_deriv = njit(cache=True)(_quad_deriv_py)
    _quad_deriv(0.0, np.array([0.0, 0.0, 10.0, 10.0]), 0.02)  # warm-up compile
else:
    _quad_deriv = _quad_deriv_py

def simulate(u, theta_deg, tau, k, n_points=600):
    """Return per-model dicts of t, x, y, vx, vy plus scalar R, H, T."""
    theta = np.deg2rad(theta_deg)
    vx0 = u * np.cos(theta)
    vy0 = u * np.sin(theta)

    # ---- no drag ----
    T_a = 2 * vy0 / g
    t_a = np.linspace(0, T_a, n_points)
    x_a = vx0 * t_a
    y_a = vy0 * t_a - 0.5 * g * t_a**2
    vx_a = np.full_like(t_a, vx0)
    vy_a = vy0 - g * t_a
    R_a, H_a = vx0 * T_a, vy0**2 / (2 * g)

    # ---- linear drag ----
    def y_of_t(t):
        return tau * (vy0 + g * tau) * (1 - np.exp(-t / tau)) - g * tau * t

    t_peak = tau * np.log(1 + vy0 / (g * tau)) if vy0 > 0 else 0.0
    t_hi = max(tau, t_peak) * 2 + 1e-3
    while y_of_t(t_hi) > 0:
        t_hi *= 1.7
        if t_hi > 1e6:
            break
    T_b = brentq(y_of_t, max(t_peak, 1e-9), t_hi)
    t_b = np.linspace(0, T_b, n_points)
    x_b = vx0 * tau * (1 - np.exp(-t_b / tau))
    y_b = tau * (vy0 + g * tau) * (1 - np.exp(-t_b / tau)) - g * tau * t_b
    vx_b = vx0 * np.exp(-t_b / tau)
    vy_b = (vy0 + g * tau) * np.exp(-t_b / tau) - g * tau
    R_b, H_b = x_b[-1], tau * vy0 - g * tau * t_peak

    # ---- quadratic drag ----
    def hit_ground(t, state, k):
        return state[1]
    hit_ground.terminal = True
    hit_ground.direction = -1

    sol = solve_ivp(_quad_deriv, [0, 200], [0.0, 0.0, vx0, vy0], args=(k,),
                     events=hit_ground, dense_output=True,
                     method='DOP853', rtol=1e-8, atol=1e-10)
    T_c = sol.t[-1]
    t_c = np.linspace(0, T_c, n_points)
    state_c = sol.sol(t_c)
    x_c, y_c, vx_c, vy_c = state_c
    R_c, H_c = x_c[-1], y_c.max()

    return {
        'nodrag':    dict(t=t_a, x=x_a, y=y_a, vx=vx_a, vy=vy_a, R=R_a, H=H_a, T=T_a),
        'linear':    dict(t=t_b, x=x_b, y=y_b, vx=vx_b, vy=vy_b, R=R_b, H=H_b, T=T_b),
        'quadratic': dict(t=t_c, x=x_c, y=y_c, vx=vx_c, vy=vy_c, R=R_c, H=H_c, T=T_c),
    }

# ----------------------------------------------------------------------
# Dark theme
# ----------------------------------------------------------------------
plt.style.use('dark_background')

BG_COLOR = '#1e1e1e'
PANEL_COLOR = '#2b2b2b'
TEXT_COLOR = '#e0e0e0'
GRID_COLOR = '#444444'
ACCENT1 = '#ff9f43'   # no drag
ACCENT2 = '#54a0ff'   # linear drag
ACCENT3 = '#1dd1a1'   # quadratic drag
ROD_COLOR = '#aaaaaa'
BUTTON_COLOR = '#3a3a3a'
BUTTON_HOVER = '#505050'

MODELS = ['nodrag', 'linear', 'quadratic']
COLORS = {'nodrag': ACCENT1, 'linear': ACCENT2, 'quadratic': ACCENT3}
LABELS = {'nodrag': 'No drag', 'linear': 'Linear drag', 'quadratic': 'Quadratic drag'}

# ----------------------------------------------------------------------
# Figure & axes layout (mirrors the pendulum app's 4-panel + controls layout)
# ----------------------------------------------------------------------
fig = plt.figure(figsize=(9, 7.2))
fig.patch.set_facecolor(BG_COLOR)

ax1     = fig.add_axes([0.07, 0.72, 0.40, 0.22])  # height vs time (growing)
ax_traj = fig.add_axes([0.55, 0.72, 0.40, 0.22])  # live trajectory (y vs x)
ax2     = fig.add_axes([0.07, 0.40, 0.40, 0.20])  # speed vs time (growing)
ax3     = fig.add_axes([0.55, 0.40, 0.40, 0.20])  # results table

def style_axis(ax, title):
    ax.set_facecolor(BG_COLOR)
    ax.grid(True, color=GRID_COLOR, linewidth=0.5)
    ax.tick_params(colors=TEXT_COLOR, labelsize=7)
    for spine in ax.spines.values():
        spine.set_color(GRID_COLOR)
    ax.xaxis.label.set_color(TEXT_COLOR)
    ax.yaxis.label.set_color(TEXT_COLOR)
    ax.title.set_color(TEXT_COLOR)
    ax.set_title(title, fontsize=9, pad=10)

style_axis(ax1, 'Height vs Time')
ax1.set_xlabel('Time (s)', fontsize=8)
ax1.set_ylabel('y (m)', fontsize=8)

style_axis(ax_traj, 'Live Trajectory')
ax_traj.set_xlabel('x (m)', fontsize=8)
ax_traj.set_ylabel('y (m)', fontsize=8)

style_axis(ax2, 'Speed vs Time')
ax2.set_xlabel('Time (s)', fontsize=8)
ax2.set_ylabel('speed (m/s)', fontsize=8)

ax3.set_facecolor(BG_COLOR)
ax3.set_xticks([]); ax3.set_yticks([])
for spine in ax3.spines.values():
    spine.set_visible(False)
ax3.set_title('Results', fontsize=9, color=TEXT_COLOR, pad=10)

# ---- line/marker artists (data set on each frame) ----
line_h = {m: ax1.plot([], [], color=COLORS[m], linewidth=1.4, label=LABELS[m])[0] for m in MODELS}
time_marker1 = ax1.axvline(0, color=TEXT_COLOR, linewidth=0.8, linestyle='--', alpha=0.6)
leg1 = ax1.legend(fontsize=6.5, facecolor=PANEL_COLOR, edgecolor=GRID_COLOR, loc='upper right')
for txt in leg1.get_texts():
    txt.set_color(TEXT_COLOR)

full_curve = {m: ax_traj.plot([], [], color=COLORS[m], linewidth=1, alpha=0.35)[0] for m in MODELS}
trace_traj = {m: ax_traj.plot([], [], color=COLORS[m], linewidth=1.8)[0] for m in MODELS}
marker_traj = {m: ax_traj.plot([], [], 'o', color=COLORS[m], markersize=7)[0] for m in MODELS}
ax_traj.axhline(0, color=ROD_COLOR, linewidth=0.8)

line_speed = {m: ax2.plot([], [], color=COLORS[m], linewidth=1.4)[0] for m in MODELS}
time_marker2 = ax2.axvline(0, color=TEXT_COLOR, linewidth=0.8, linestyle='--', alpha=0.6)

results_table = None  # created/replaced in recompute_and_reset

all_artists = (list(line_h.values()) + [time_marker1] +
               list(full_curve.values()) + list(trace_traj.values()) + list(marker_traj.values()) +
               list(line_speed.values()) + [time_marker2])

# ----------------------------------------------------------------------
# Global state
# ----------------------------------------------------------------------
current = {}
animation_state = {'step': 0, 'skip': 3, 'paused': False, 'closed': False,
                    'holding': False, 'hold_counter': 0, 'hold_frames': 50}
N_FRAMES = 500

def recompute_and_reset(u, theta_deg, tau, k):
    global results_table
    if animation_state['closed']:
        return
    if u <= 0 or tau <= 0 or k <= 0:
        print("u, tau, and k must be positive numbers.")
        return

    data = simulate(u, theta_deg, tau, k, n_points=600)
    T_max = max(data[m]['T'] for m in MODELS)
    master_t = np.linspace(0, T_max, N_FRAMES)

    interp = {}
    for m in MODELS:
        d = data[m]
        interp[m] = dict(
            x=np.interp(master_t, d['t'], d['x']),
            y=np.interp(master_t, d['t'], d['y']),
            speed=np.interp(master_t, d['t'], np.hypot(d['vx'], d['vy'])),
        )
    current.update(data=data, master_t=master_t, interp=interp)

    # -- axis limits --
    ax1.set_xlim(0, T_max)
    ymax = max(data[m]['y'].max() for m in MODELS)
    ax1.set_ylim(0, ymax * 1.25 + 1e-6)

    xmax = max(data[m]['x'].max() for m in MODELS)
    ax_traj.set_xlim(0, xmax * 1.05 + 1e-6)
    ax_traj.set_ylim(0, ymax * 1.3 + 1e-6)
    ax_traj.set_title(f'Live Trajectory  (u={u:g} m/s, $\\theta$={theta_deg:g}°)', fontsize=9, color=TEXT_COLOR, pad=10)
    for m in MODELS:
        full_curve[m].set_data(data[m]['x'], data[m]['y'])

    ax2.set_xlim(0, T_max)
    speed_max = max(np.hypot(data[m]['vx'], data[m]['vy']).max() for m in MODELS)
    ax2.set_ylim(0, speed_max * 1.25 + 1e-6)

    # -- results table --
    if results_table is not None:
        results_table.remove()
    rows = [["Model", "Range (m)", "Height (m)", "Time (s)"]]
    for m in MODELS:
        d = data[m]
        rows.append([LABELS[m], f"{d['R']:.2f}", f"{d['H']:.2f}", f"{d['T']:.2f}"])
    results_table = ax3.table(cellText=rows, cellLoc='center', bbox=[0.0, 0.0, 1.0, 0.78])
    for (r, c), cell in results_table.get_celld().items():
        cell.set_edgecolor(GRID_COLOR)
        if r == 0:
            cell.set_facecolor(BUTTON_COLOR)
            cell.set_text_props(color=TEXT_COLOR, weight='bold', fontsize=8)
        else:
            cell.set_facecolor(PANEL_COLOR)
            cell.set_text_props(color=TEXT_COLOR, fontsize=8)
            if c == 0:
                cell.set_text_props(color=COLORS[MODELS[r - 1]], weight='bold', fontsize=8)

    animation_state['step'] = 0
    animation_state['holding'] = False
    animation_state['hold_counter'] = 0
    fig.canvas.draw_idle()

# ----------------------------------------------------------------------
# Defaults & initial draw
# ----------------------------------------------------------------------
defaults = {'u': '20', 'theta': '45', 'tau': '2.0', 'k': '0.02'}
recompute_and_reset(float(defaults['u']), float(defaults['theta']),
                     float(defaults['tau']), float(defaults['k']))

# ----------------------------------------------------------------------
# Animation
# ----------------------------------------------------------------------
def update(_frame):
    if animation_state['closed'] or animation_state['paused'] or 'master_t' not in current:
        return all_artists

    n = len(current['master_t'])

    if animation_state['holding']:
        # Frozen on the final frame -- just count down the hold period
        animation_state['hold_counter'] += 1
        if animation_state['hold_counter'] >= animation_state['hold_frames']:
            animation_state['holding'] = False
            animation_state['hold_counter'] = 0
            animation_state['step'] = 0
        idx = n - 1
    else:
        idx = min(animation_state['step'], n - 1)
        animation_state['step'] += animation_state['skip']
        if animation_state['step'] >= n:
            # Reached the end -- start the 1-second hold before looping back
            animation_state['holding'] = True
            animation_state['hold_counter'] = 0

    t = current['master_t']
    time_marker1.set_xdata([t[idx], t[idx]])
    time_marker2.set_xdata([t[idx], t[idx]])

    for m in MODELS:
        d = current['data'][m]
        landed = t[idx] > d['T']
        upto = t[:idx + 1]
        line_h[m].set_data(upto, np.interp(upto, d['t'], d['y']))
        line_speed[m].set_data(upto, np.interp(upto, d['t'], np.hypot(d['vx'], d['vy'])))

        ip = current['interp'][m]
        trace_traj[m].set_data(ip['x'][:idx + 1], ip['y'][:idx + 1])
        marker_traj[m].set_data([ip['x'][idx]], [ip['y'][idx]])
        marker_traj[m].set_alpha(0.4 if landed else 1.0)

    return all_artists

anim = FuncAnimation(fig, update, interval=20, blit=False, cache_frame_data=False)

def on_close(event):
    animation_state['closed'] = True
    animation_state['paused'] = True
    try:
        anim.event_source.stop()
    except Exception:
        pass

fig.canvas.mpl_connect('close_event', on_close)

# ----------------------------------------------------------------------
# Text box controls: u, theta, tau, k
# ----------------------------------------------------------------------
box_w, box_h = 0.10, 0.05
row_y = 0.20

def make_textbox(ax_pos, label, initial):
    ax = fig.add_axes(ax_pos)
    ax.set_facecolor(PANEL_COLOR)
    tb = TextBox(ax, label, initial=initial, color=PANEL_COLOR, hovercolor=BUTTON_HOVER)
    tb.label.set_color(TEXT_COLOR)
    tb.label.set_fontsize(8)
    tb.text_disp.set_color(TEXT_COLOR)
    return tb

tb_u     = make_textbox([0.08, row_y, box_w, box_h], 'u (m/s)  ', defaults['u'])
tb_theta = make_textbox([0.26, row_y, box_w, box_h], r'$\theta$ (deg)  ', defaults['theta'])
tb_tau   = make_textbox([0.44, row_y, box_w, box_h], r'$\tau$ (s)  ', defaults['tau'])
tb_k     = make_textbox([0.62, row_y, box_w, box_h], 'k (1/m)  ', defaults['k'])

# ---- Run button ----
ax_run = fig.add_axes([0.82, row_y, 0.10, box_h])
ax_run.set_facecolor(BUTTON_COLOR)
btn_run = Button(ax_run, 'Run', color=BUTTON_COLOR, hovercolor=BUTTON_HOVER)
btn_run.label.set_color(TEXT_COLOR)
btn_run.label.set_fontsize(8)

def on_run(event):
    if animation_state['closed']:
        return
    try:
        u = float(tb_u.text)
        theta_deg = float(tb_theta.text)
        tau = float(tb_tau.text)
        k = float(tb_k.text)
        recompute_and_reset(u, theta_deg, tau, k)
    except ValueError:
        print("Please enter valid numbers in all fields.")

btn_run.on_clicked(on_run)

# ---- Play/Pause button ----
ax_play = fig.add_axes([0.08, 0.10, 0.14, box_h])
ax_play.set_facecolor(BUTTON_COLOR)
btn_play = Button(ax_play, 'Pause', color=BUTTON_COLOR, hovercolor=BUTTON_HOVER)
btn_play.label.set_color(TEXT_COLOR)
btn_play.label.set_fontsize(8)

def on_play_pause(event):
    if animation_state['closed']:
        return
    animation_state['paused'] = not animation_state['paused']
    btn_play.label.set_text('Play' if animation_state['paused'] else 'Pause')
    fig.canvas.draw_idle()

btn_play.on_clicked(on_play_pause)

if not NUMBA_AVAILABLE:
    print("Tip: install numba ('pip install numba') for faster quadratic-drag simulation.")

plt.show()