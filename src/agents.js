// Sistema de agentes (preparado para el futuro).
// La taberna registra "sitios" (sillas, bancos, detrás de la barra) donde podrán estar tus agentes.
// Ejemplo de uso futuro:
//   G.Agents.spawn({ id: 'tabernero', name: 'Hans', seatId: 'barra-tabernero',
//                    palette: { skin:'#e0ac69', hair:'#8a5a2b', shirt:'#7a2e2e', shirtDark:'#4f1d1d', pants:'#3a2b20', boots:'#1d1410' },
//                    greeting: 'Guten Abend! Was darf es sein?' });
(function () {
  const Agents = {
    seats: [],      // { id, x, y, dir, label }
    list: [],       // agentes activos
    showSeats: false,

    addSeat(seat) { this.seats.push(seat); },

    spawn(def) {
      const seat = this.seats.find((s) => s.id === def.seatId);
      const agent = {
        id: def.id,
        name: def.name,
        greeting: def.greeting || '...',
        palette: def.palette || G.palettes.player,
        x: seat ? seat.x : def.x,
        y: seat ? seat.y : def.y,
        dir: seat ? seat.dir : 'down',
        anim: 0,
        moving: false,
        update(dt) { /* aquí irá el comportamiento (IA, rutas, etc.) */ },
        draw(g) { G.drawCharacter(g, this.x, this.y, this.dir, this.anim, this.moving, this.palette); },
      };
      this.list.push(agent);
      return agent;
    },

    update(dt) { for (const a of this.list) a.update(dt); },

    drawables() {
      return this.list.map((a) => ({ sortY: a.y, draw: (g) => a.draw(g) }));
    },

    // Los agentes también son interactuables: hablar con ellos.
    interactables() {
      return this.list.map((a) => ({ name: a.name, desc: a.greeting, x: a.x, y: a.y - 10, r: 40 }));
    },

    drawSeats(g, t) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      for (const s of this.seats) {
        g.fillStyle = `rgba(110, 200, 255, ${0.25 + pulse * 0.25})`;
        g.beginPath();
        g.ellipse(s.x, s.y, 8, 4, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(160, 225, 255, 0.9)';
        g.lineWidth = 1;
        g.stroke();
      }
    },
  };

  G.Agents = Agents;
})();
