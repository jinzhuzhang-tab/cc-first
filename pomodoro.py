import tkinter as tk
from tkinter import ttk
from math import pi, cos, sin
import time

WORK_MIN = 25
SHORT_BREAK_MIN = 5
LONG_BREAK_MIN = 15
LONG_BREAK_AFTER = 4

COLORS = {
    'work':      {'main': '#e74c3c', 'light': '#fce4e4', 'label': '工作时间'},
    'short':     {'main': '#2ecc71', 'light': '#e4fceb', 'label': '短休时间'},
    'long':      {'main': '#3498db', 'light': '#e4f0fc', 'label': '长休时间'},
}

class PomodoroApp:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title('番茄钟 - Pomodoro')
        self.root.geometry('400x560')
        self.root.resizable(False, False)
        self.root.configure(bg='#1a1a2e')

        # center on screen
        self.root.update_idletasks()
        w, h = 400, 560
        sw = self.root.winfo_screenwidth()
        sh = self.root.winfo_screenheight()
        x = (sw - w) // 2
        y = (sh - h) // 2
        self.root.geometry(f'{w}x{h}+{x}+{y}')

        self.mode = 'work'
        self.total_seconds = WORK_MIN * 60
        self.remaining = self.total_seconds
        self.running = False
        self.timer_id = None
        self.session_count = 0
        self.work_sessions = 0
        self.always_on_top = tk.BooleanVar(value=False)

        self._build_ui()
        self._update_display()

    def _build_ui(self):
        # Dark theme style
        self.root.tk_setPalette(
            background='#1a1a2e',
            foreground='#eeeeee',
            activeBackground='#1f2f4c',
            activeForeground='#eeeeee',
            selectColor='#3498db',
            selectBackground='#3498db',
            selectForeground='#ffffff',
        )

        main = tk.Frame(self.root, bg='#1a1a2e')
        main.pack(expand=True, fill='both', padx=20, pady=20)

        # Mode tabs
        tabs_frame = tk.Frame(main, bg='#16213e')
        tabs_frame.pack(pady=(0, 20))
        self.tab_buttons = {}
        for mode, cfg in [('work', '工作 25分'), ('short', '短休 5分'), ('long', '长休 15分')]:
            btn = tk.Button(
                tabs_frame, text=cfg,
                command=lambda m=mode: self._set_mode(m),
                font=('Microsoft YaHei UI', 10, 'bold'),
                bg='#16213e', fg='#999999', bd=0,
                activebackground='#16213e',
                padx=12, pady=6,
                cursor='hand2',
            )
            btn.pack(side='left', padx=2, pady=2)
            self.tab_buttons[mode] = btn
        self.tab_buttons['work'].configure(bg='#e74c3c', fg='white')

        # Canvas ring
        ring_size = 260
        self.canvas = tk.Canvas(main, width=ring_size, height=ring_size,
                                bg='#1a1a2e', highlightthickness=0)
        self.canvas.pack(pady=(0, 15))
        self._draw_ring()

        # Time label (on top of canvas)
        self.time_label = tk.Label(main, text='25:00',
                                   font=('Consolas', 52, 'bold'),
                                   fg='#eeeeee', bg='#1a1a2e')
        self.time_label.place(in_=self.canvas, relx=0.5, rely=0.42, anchor='center')

        self.phase_label = tk.Label(main, text='工作时间',
                                    font=('Microsoft YaHei UI', 11),
                                    fg='#999999', bg='#1a1a2e')
        self.phase_label.place(in_=self.canvas, relx=0.5, rely=0.58, anchor='center')

        # Controls
        ctrl = tk.Frame(main, bg='#1a1a2e')
        ctrl.pack(pady=15)

        self._make_icon_btn(ctrl, '↺', self._reset, 44).pack(side='left', padx=8)

        self.play_btn = tk.Button(ctrl, text='▶',
                                  font=('', 22), fg='white', bd=0,
                                  activeforeground='white',
                                  cursor='hand2', width=3, height=1,
                                  command=self._toggle)
        self.play_btn.pack(side='left', padx=8)
        self._update_play_btn_color()

        self._make_icon_btn(ctrl, '⏭', self._skip, 44).pack(side='left', padx=8)

        # Session count
        self.session_label = tk.Label(main,
                                      text=f'已完成: 0 个番茄',
                                      font=('Microsoft YaHei UI', 10),
                                      fg='#999999', bg='#1a1a2e')
        self.session_label.pack(pady=(5, 15))

        # Always on top toggle
        top_frame = tk.Frame(main, bg='#1a1a2e')
        top_frame.pack()
        self.top_cb = tk.Checkbutton(
            top_frame, text='窗口置顶',
            variable=self.always_on_top,
            command=self._toggle_on_top,
            bg='#1a1a2e', fg='#999999',
            selectcolor='#1a1a2e',
            activebackground='#1a1a2e',
            activeforeground='#999999',
            font=('Microsoft YaHei UI', 9),
            cursor='hand2',
        )
        self.top_cb.pack()

    def _make_icon_btn(self, parent, text, cmd, size):
        btn = tk.Button(parent, text=text, font=('', 16),
                        fg='#eeeeee', bg='#16213e', bd=0,
                        activebackground='#1f2f4c', activeforeground='#eeeeee',
                        width=3, height=1, cursor='hand2', command=cmd)
        return btn

    def _draw_ring(self):
        self.canvas.delete('ring')
        cx, cy, r = 130, 130, 118
        bg_color = '#16213e'
        fg_color = COLORS[self.mode]['main']
        self.canvas.create_oval(cx-r, cy-r, cx+r, cy+r,
                                outline=bg_color, width=9, tags='ring')
        self._ring_arc = self.canvas.create_arc(
            cx-r, cy-r, cx+r, cy+r,
            start=90, extent=359.999,
            outline=fg_color, width=9,
            style='arc', tags='ring'
        )

    def _update_ring(self, fraction):
        color = COLORS[self.mode]['main']
        self.canvas.delete('ring')
        cx, cy, r = 130, 130, 118
        self.canvas.create_oval(cx-r, cy-r, cx+r, cy+r,
                                outline='#16213e', width=9, tags='ring')
        if fraction > 0:
            extent = -fraction * 359.999
            self.canvas.create_arc(
                cx-r, cy-r, cx+r, cy+r,
                start=90, extent=extent,
                outline=color, width=9,
                style='arc', tags='ring'
            )

    def _update_play_btn_color(self):
        color = COLORS[self.mode]['main']
        self.play_btn.configure(bg=color, activebackground=color)

    def _set_mode(self, mode):
        if self.running:
            return
        self.mode = mode
        mins = {'work': WORK_MIN, 'short': SHORT_BREAK_MIN, 'long': LONG_BREAK_MIN}[mode]
        self.total_seconds = mins * 60
        self.remaining = self.total_seconds
        self.phase_label.configure(text=COLORS[mode]['label'])
        for m, btn in self.tab_buttons.items():
            if m == mode:
                btn.configure(bg=COLORS[m]['main'], fg='white')
            else:
                btn.configure(bg='#16213e', fg='#999999')
        self._update_play_btn_color()
        self._update_display()

    def _format_time(self, s):
        m, sec = divmod(s, 60)
        return f'{m:02d}:{sec:02d}'

    def _update_display(self):
        self.time_label.configure(text=self._format_time(self.remaining))
        fraction = self.remaining / self.total_seconds if self.total_seconds > 0 else 0
        self._update_ring(fraction)
        self.root.title(f'{self._format_time(self.remaining)} - 番茄钟')

    def _tick(self):
        if self.remaining <= 0:
            self._finish_phase()
            return
        self.remaining -= 1
        self._update_display()

    def _start(self):
        self.running = True
        self.play_btn.configure(text='⏸')
        self._tick_loop()

    def _tick_loop(self):
        if not self.running:
            return
        self._tick()
        if self.running:
            self.timer_id = self.root.after(1000, self._tick_loop)

    def _stop(self):
        self.running = False
        self.play_btn.configure(text='▶')
        if self.timer_id:
            self.root.after_cancel(self.timer_id)
            self.timer_id = None

    def _toggle(self):
        if self.running:
            self._stop()
        else:
            self._start()

    def _reset(self):
        self._stop()
        self.remaining = self.total_seconds
        self._update_display()

    def _skip(self):
        self._stop()
        self.remaining = 0
        self._finish_phase()

    def _finish_phase(self):
        self._stop()
        self.root.bell()
        self.root.focus_force()

        if self.mode == 'work':
            self.session_count += 1
            self.work_sessions += 1
            self.session_label.configure(text=f'已完成: {self.session_count} 个番茄')

            if self.work_sessions >= LONG_BREAK_AFTER:
                self.work_sessions = 0
                self._set_mode('long')
            else:
                self._set_mode('short')
        else:
            self._set_mode('work')

    def _toggle_on_top(self):
        self.root.attributes('-topmost', self.always_on_top.get())

    def run(self):
        self.root.mainloop()


if __name__ == '__main__':
    PomodoroApp().run()
