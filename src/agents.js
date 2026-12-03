// Sistema de agentes (preparado para el futuro).
// Cada sala registra "sitios" (sillas, bancos, detrás de la barra...) donde podrán estar tus agentes.
// Pulsa G en el juego para verlos. Ejemplo de uso futuro:
//   G.Agents.spawn({ id: 'tabernero', name: 'Hans', seatId: 'barra-tabernero',
//                    palette: { H:'#8a5a2b', h:'#5c3a1a', S:'#e0ac69', s:'#c68e52', B:'#7a2e2e', L:'#a84444', D:'#4f1d1d', K:'#3a2b20', P:'#3a2b20', X:'#1d1410' },
//                    greeting: 'Guten Abend! Was darf es sein?' });
(function () {
  const Agents = {
    seats: [],      // { id, room, x, y, dir }
    list: [],       // agentes activos
    showSeats: false,

    addSeat(seat) {
      if (!this.seats.some((s) => s.id === seat.id)) this.seats.push(seat);
    },

    spawn(def) {
      const seat = this.seats.find((s) => s.id === def.seatId);
      const agent = {
        id: def.id,
        name: def.name,
        greeting: def.greeting || '...',
        palette: def.palette || G.palettes.player,
        room: seat ? seat.room : def.room || 'taberna',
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

    drawables(roomId) {
      return this.list.filter((a) => a.room === roomId).map((a) => ({ sortY: a.y, draw: (g) => a.draw(g) }));
    },

    // Los agentes también son interactuables: hablar con ellos.
    interactables(roomId) {
      return this.list.filter((a) => a.room === roomId).map((a) => ({ name: a.name, desc: a.greeting, x: a.x, y: a.y - 5, r: 20 }));
    },

    drawSeats(g, t, roomId) {
      const on = Math.floor(t * 3) % 2 === 0;
      for (const s of this.seats) {
        if (s.room !== roomId) continue;
        const x = Math.round(s.x), y = Math.round(s.y);
        G.px.ell(g, x, y, 4, 2, on ? '#6ec8ff' : '#3a8ac0');
        G.px.ell(g, x, y, 2, 1, '#d8f2ff');
      }
    },
  };

  G.Agents = Agents;
})();
