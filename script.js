(function () {
        "use strict";
        var d = document,
          root = d.documentElement,
          w = window;
        if (!d.querySelectorAll || !d.createElementNS || !root.classList)
          return;
        var NS = "http://www.w3.org/2000/svg";
        var pages = [].slice.call(d.querySelectorAll(".page")),
          cur = 0,
          show = false,
          calm = false,
          timer = null;
        function $(i) {
          return d.getElementById(i);
        }
        var reduce =
          w.matchMedia &&
          w.matchMedia("(prefers-reduced-motion: reduce)").matches;
        root.classList.add("js");

        /* special areas per page, in PDF points: [page,x0,y0,x1,y1,entrance,loop] */
        var Z = [
          [1, 420, 0, 595, 100, "fly", "flap"],
          [1, 120, 135, 485, 285, "drop", "breathe"],
          [1, 0, 385, 595, 425, "slide", ""],
          [1, 200, 495, 400, 570, "pop", "bob"],
          [2, 470, 20, 595, 80, "pop", "bob"],
          [3, 470, 20, 595, 80, "pop", "bob"],
          [4, 470, 20, 595, 80, "pop", "bob"],
          [6, 470, 20, 595, 80, "pop", "bob"],
          [7, 470, 20, 595, 80, "pop", "bob"],
          [8, 470, 20, 595, 80, "pop", "bob"],
          [2, 0, 690, 125, 815, "fly", "flap"],
          [3, 0, 690, 125, 815, "fly", "flap"],
          [4, 0, 690, 125, 815, "fly", "flap"],
          [6, 0, 690, 125, 815, "fly", "flap"],
          [7, 0, 690, 125, 815, "fly", "flap"],
          [8, 0, 690, 125, 815, "fly", "flap"],
          [5, 450, 0, 595, 100, "fly", "flap"],
          [5, 0, 0, 240, 135, "drop", "breathe"],
          [9, 100, 160, 500, 240, "drop", "breathe"],
          [9, 150, 330, 450, 465, "drop", "breathe"],
        ];

        function build(sec, n) {
          if (sec.built) return;
          sec.built = true;
          var svg = sec.querySelector("svg"),
            kids = [].slice.call(svg.childNodes),
            i,
            k;
          for (i = 0; i < kids.length; i++) {
            k = kids[i];
            if (k.nodeType !== 1 || k.nodeName === "defs") continue;
            var b = box(k);
            if (!b || (!b.width && !b.height)) continue;
            var img =
              k.querySelector("[data-img]") ||
              (k.getAttribute("data-img") ? k : null);
            if (b.width * b.height > 595 * 842 * 0.45)
              continue; /* page backgrounds stay still */
            var cx = b.x + b.width / 2,
              cy = b.y + b.height / 2,
              fx = "rise",
              loop = "",
              j,
              z;
            if (img) {
              fx = "photo";
            } else if (k.querySelector("use"))
              fx = b.height > 18 ? "drop" : "rise";
            else if (b.width > 110 && b.width > b.height * 2.2) fx = "wipe";
            else if (b.width < 20 && b.height < 20) fx = "pop";
            else fx = "fade";
            for (j = 0; j < Z.length; j++) {
              z = Z[j];
              if (
                z[0] === n &&
                cx >= z[1] &&
                cx <= z[3] &&
                cy >= z[2] &&
                cy <= z[4] &&
                !img
              ) {
                fx = z[5];
                loop = z[6];
                break;
              }
            }
            var g = el("g");
            g.setAttribute("class", "a " + fx);
            var delay =
              (Math.max(0, cy) / 842) * 1.7 + (Math.max(0, cx) / 595) * 0.45;
            g.style.animationDelay = delay.toFixed(2) + "s";
            svg.insertBefore(g, k);
            if (img) {
              var p = el("g"),
                zg = el("g");
              p.setAttribute("class", "ph");
              zg.setAttribute("class", "z");
              zg.appendChild(k);
              p.appendChild(zg);
              g.appendChild(p);
              p.addEventListener("click", zoom(svg, k, b), false);
            } else if (loop) {
              var lg = el("g");
              lg.setAttribute("class", "l " + loop);
              lg.style.transformOrigin = originOf(n, cx, cy);
              lg.appendChild(k);
              g.appendChild(lg);
            } else g.appendChild(k);
          }
        }
        function el(t) {
          return d.createElementNS(NS, t);
        }
        function originOf(n, cx, cy) {
          for (var j = 0; j < Z.length; j++) {
            var z = Z[j];
            if (
              z[0] === n &&
              cx >= z[1] &&
              cx <= z[3] &&
              cy >= z[2] &&
              cy <= z[4]
            )
              return (z[1] + z[3]) / 2 + "px " + (z[2] + z[4]) / 2 + "px";
          }
          return "50% 50%";
        }
        /* bounding box in page units (images referenced from the shared store included) */
        function box(k) {
          try {
            var u = k.getAttribute("data-img")
              ? k
              : k.querySelector("[data-img]");
            if (!u) return k.getBBox();
            var bb = u.getBBox(),
              m = u.transform.baseVal.consolidate(),
              x = bb.x,
              y = bb.y,
              W = bb.width,
              H = bb.height;
            if (m) {
              m = m.matrix;
              return {
                x: m.a * x + m.e,
                y: m.d * y + m.f,
                width: m.a * W,
                height: m.d * H,
              };
            }
            return bb;
          } catch (e) {
            return null;
          }
        }
        function zoom(svg, node, b) {
          return function () {
            if (b.width > 400) return;
            var s = el("svg"),
              defs = svg.querySelector("defs");
            s.setAttribute("viewBox", [b.x, b.y, b.width, b.height].join(" "));
            s.appendChild(node.cloneNode(true));
            $("box").innerHTML = "";
            $("box").appendChild(s);
            $("box").style.display = "block";
          };
        }
        $("box").onclick = function () {
          this.style.display = "none";
        };

        function play(sec) {
          if (sec.seen) return;
          sec.seen = true;
          sec.classList.remove("wait");
          sec.classList.add("go");
          sec.t = setTimeout(function () {
            sec.classList.remove("go");
          }, 4800);
          burst();
        }
        function reset(sec) {
          clearTimeout(sec.t);
          sec.seen = false;
          sec.classList.remove("go");
          sec.classList.add("wait");
        }
        function replay() {
          var s = pages[cur];
          reset(s);
          void s.offsetWidth;
          setTimeout(function () {
            play(s);
          }, 60);
        }

        function check() {
          var h = w.innerHeight || root.clientHeight,
            best = 0,
            i,
            r,
            v;
          if (!show) {
            for (i = 0; i < pages.length; i++) {
              r = pages[i].getBoundingClientRect();
              v = Math.min(r.bottom, h) - Math.max(r.top, 0);
              pages[i].classList.toggle("on", v > 0);
              if (v > Math.min(h, r.height) * 0.25) {
                if (!pages[i].built) {
                  try {
                    build(pages[i], i + 1);
                  } catch (e) {}
                }
                play(pages[i]);
              }
              if (v > best) {
                best = v;
                cur = i;
              }
            }
          }
          var max = root.scrollHeight - h,
            y = w.pageYOffset || root.scrollTop;
          $("bar").style.width =
            (show ? (cur + 1) / pages.length : max > 0 ? y / max : 0) * 100 +
            "%";
          $("num").textContent = cur + 1 + "/" + pages.length;
        }
        function fit() {
          var W = w.innerWidth,
            H = w.innerHeight,
            headerHeight = 0;
          pages.forEach(function (p) {
            if (!show) {
              p.style.width = p.style.marginLeft = p.style.marginTop = "";
              return;
            }
            var availableH = Math.max(240, H - headerHeight - 84);
            var pw = Math.min(W, (availableH * 595.276) / 841.89),
              ph = (pw * 841.89) / 595.276;
            p.style.width = pw + "px";
            p.style.marginLeft = -pw / 2 + "px";
            p.style.marginTop = -ph / 2 + "px";
          });
          size();
          check();
        }
        function go(i) {
          i = (i + pages.length) % pages.length;
          if (show) {
            pages[cur].classList.remove("cur", "on");
            reset(pages[cur]);
            cur = i;
            if (!pages[cur].built) {
              try {
                build(pages[cur], cur + 1);
              } catch (e) {}
            }
            pages[i].classList.add("cur", "on");
            reset(pages[i]);
            void pages[i].offsetWidth;
            play(pages[i]);
            check();
          } else {
            cur = i;
            try {
              pages[i].scrollIntoView({
                behavior: calm ? "auto" : "smooth",
                block: "start",
              });
            } catch (e) {
              pages[i].scrollIntoView();
            }
          }
        }
        function setShow(on) {
          if (on === show) return;
          var at = cur;
          show = on;
          root.classList.toggle("show", on);
          $("present").textContent = on ? "Exit" : "Present";
          var f = on
            ? root.requestFullscreen ||
              root.webkitRequestFullscreen ||
              root.msRequestFullscreen
            : d.exitFullscreen || d.webkitExitFullscreen || d.msExitFullscreen;
          if (
            f &&
            (on ||
              d.fullscreenElement ||
              d.webkitFullscreenElement ||
              d.msFullscreenElement)
          ) {
            try {
              var p = f.call(on ? root : d);
              if (p && p["catch"]) p["catch"](function () {});
            } catch (e) {}
          }
          fit();
          if (on) {
            go(at);
          } else {
            pages.forEach(function (p) {
              p.classList.remove("cur");
            });
            pages[at].scrollIntoView();
            check();
          }
        }
        function auto(on) {
          clearInterval(timer);
          timer = null;
          if (on)
            timer = setInterval(function () {
              if (!d.hidden && $("box").style.display !== "block") go(cur + 1);
            }, 7000);
          $("auto").textContent = on ? "Stop" : "Auto";
        }
        function setCalm(c) {
          calm = c;
          root.classList.toggle("calm", c);
          $("motion").textContent = c ? "Animation off" : "Animation on";
          $("motion").setAttribute("aria-pressed", c ? "true" : "false");
          if (!c) loop();
        }

        $("prev").onclick = function () {
          go(cur - 1);
        };
        $("next").onclick = function () {
          go(cur + 1);
        };
        $("present").onclick = function () {
          setShow(!show);
        };
        $("auto").onclick = function () {
          auto(!timer);
        };
        $("again").onclick = replay;
        $("motion").onclick = function () {
          setCalm(!calm);
        };
        d.addEventListener(
          "keydown",
          function (e) {
            var k = e.keyCode;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (k === 27) {
              $("box").style.display = "none";
              setShow(false);
            } else if (k === 80) setShow(!show);
            else if (k === 82) replay();
            else if (
              k === 39 ||
              k === 34 ||
              (show &&
                (k === 40 || (k === 32 && e.target.nodeName !== "BUTTON")))
            ) {
              e.preventDefault();
              go(cur + 1);
            } else if (k === 37 || k === 33 || (show && k === 38)) {
              e.preventDefault();
              go(cur - 1);
            }
          },
          false,
        );
        function fsChange() {
          if (!d.fullscreenElement && !d.webkitFullscreenElement && show)
            setShow(false);
        }
        d.addEventListener("fullscreenchange", fsChange, false);
        d.addEventListener("webkitfullscreenchange", fsChange, false);
        var sx = null,
          sy;
        d.addEventListener(
          "touchstart",
          function (e) {
            sx = e.touches.length === 1 ? e.touches[0].clientX : null;
            if (sx !== null) sy = e.touches[0].clientY;
          },
          false,
        );
        d.addEventListener(
          "touchend",
          function (e) {
            if (
              !show ||
              sx === null ||
              (w.visualViewport && w.visualViewport.scale > 1.05)
            )
              return;
            var dx = e.changedTouches[0].clientX - sx,
              dy = e.changedTouches[0].clientY - sy;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4)
              go(cur + (dx < 0 ? 1 : -1));
          },
          false,
        );

        /* petals, sparkles and little butterflies floating over the pages */
        var cv = $("fx"),
          cx = cv.getContext && cv.getContext("2d"),
          P = [],
          running = false,
          W = 0,
          H = 0;
        var raf =
          w.requestAnimationFrame ||
          function (f) {
            return setTimeout(function () {
              f(Date.now());
            }, 33);
          };
        function size() {
          if (!cx) return;
          var r = Math.min(w.devicePixelRatio || 1, 2);
          W = w.innerWidth;
          H = w.innerHeight;
          cv.width = W * r;
          cv.height = H * r;
          cx.setTransform(r, 0, 0, r, 0, 0);
        }
        function rnd(a, b) {
          return a + Math.random() * (b - a);
        }
        function make(type) {
          return {
            t: type,
            x: rnd(0, W),
            y: rnd(0, H),
            s: type === 2 ? rnd(7, 12) : rnd(2, 5),
            vx: rnd(-0.25, 0.25),
            vy: type === 2 ? rnd(-0.6, -0.25) : rnd(-0.45, -0.1),
            p: rnd(0, 6.3),
            life: -1,
          };
        }
        function burst() {
          if (calm || !cx || W < 700) return;
          var x = rnd(W * 0.2, W * 0.8),
            y = rnd(H * 0.15, H * 0.6),
            i,
            a,
            v;
          for (i = 0; i < 22; i++) {
            a = rnd(0, 6.3);
            v = rnd(0.6, 3);
            P.push({
              t: 1,
              x: x,
              y: y,
              s: rnd(2, 5),
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v,
              p: rnd(0, 6.3),
              life: 70,
            });
          }
        }
        function draw(t) {
          if (calm || d.hidden) {
            running = false;
            cx.clearRect(0, 0, W, H);
            return;
          }
          cx.clearRect(0, 0, W, H);
          for (var i = P.length - 1; i >= 0; i--) {
            var o = P[i];
            o.x += o.vx + Math.sin(t / 900 + o.p) * 0.3;
            o.y += o.vy;
            if (o.life > 0) {
              o.life--;
              o.vy += 0.03;
              if (!o.life) {
                P.splice(i, 1);
                continue;
              }
            } else {
              if (o.y < -20) {
                o.y = H + 20;
                o.x = rnd(0, W);
              }
              if (o.x < -20) o.x = W + 20;
              if (o.x > W + 20) o.x = -20;
            }
            cx.save();
            cx.translate(o.x, o.y);
            cx.globalAlpha =
              (o.life > 0 ? o.life / 70 : 1) * (o.t === 0 ? 0.35 : 0.65);
            if (o.t === 2) {
              var f = 0.3 + Math.abs(Math.sin(t / 130 + o.p)) * 0.7,
                s = o.s,
                side;
              cx.rotate(Math.sin(t / 1100 + o.p) * 0.4);
              cx.fillStyle = "#a93bb5";
              for (side = -1; side < 2; side += 2) {
                cx.save();
                cx.scale(side * f, 1);
                cx.beginPath();
                cx.moveTo(0, 0);
                cx.bezierCurveTo(s * 0.4, -s * 1.4, s * 1.7, -s * 1.1, s, 0);
                cx.bezierCurveTo(s * 1.3, s * 0.8, s * 0.4, s * 1.1, 0, 0);
                cx.fill();
                cx.restore();
              }
            } else {
              var r = o.s * (0.7 + 0.3 * Math.sin(t / 250 + o.p));
              cx.fillStyle = o.t ? "#ffd36e" : "#d65be0";
              cx.beginPath();
              cx.moveTo(0, -r * 1.8);
              cx.quadraticCurveTo(0, 0, r * 1.8, 0);
              cx.quadraticCurveTo(0, 0, 0, r * 1.8);
              cx.quadraticCurveTo(0, 0, -r * 1.8, 0);
              cx.quadraticCurveTo(0, 0, 0, -r * 1.8);
              cx.fill();
            }
            cx.restore();
          }
          raf(draw);
        }
        function loop() {
          if (!cx || running || calm) return;
          running = true;
          raf(draw);
        }
        d.addEventListener("visibilitychange", loop, false);

        function start() {
          size();
          var i;
          pages.forEach(function (p) {
            p.classList.add("wait");
          });
          if (W >= 700) {
            for (i = 0; i < 32; i++) P.push(make(0));
            for (i = 0; i < 6; i++) P.push(make(2));
          }
          if (reduce) setCalm(true);
          else if (W >= 700) loop();
          var q = false;
          w.addEventListener(
            "scroll",
            function () {
              if (q) return;
              q = true;
              raf(function () {
                q = false;
                check();
              });
            },
            false,
          );
          w.addEventListener("resize", fit, false);
          w.addEventListener(
            "beforeprint",
            function () {
              pages.forEach(function (p) {
                p.classList.remove("wait", "go");
              });
            },
            false,
          );
          check();
        }
        if (d.readyState === "loading")
          d.addEventListener("DOMContentLoaded", start, { once: true });
        else start();
      })();
