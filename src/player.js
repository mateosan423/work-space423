// El personaje controlable.
(function () {
  class Player {
    constructor(x, y) {
      this.x = x;            // posición de los pies
      this.y = y;
      this.dir = 'down';
      this.moving = false;
      this.anim = 0;
      // (la paleta se lee al dibujar: cambia al equipar la pechera)
    }

    box(x = this.x, y = this.y) {
      return { x: x - 4, y: y - 3, w: 8, h: 3 }; // caja de colisión en los pies
    }

    update(dt, world) {
      const a = G.Input.axis();
      const run = G.Input.running();
      const speed = G.PLAYER_SPEED * (run ? G.RUN_MULT : 1);
      this.moving = a.x !== 0 || a.y !== 0;

      if (this.moving) {
        if (Math.abs(a.x) > Math.abs(a.y)) this.dir = a.x > 0 ? 'right' : 'left';
        else this.dir = a.y > 0 ? 'down' : 'up';
        this.anim += dt * (run ? 11 : 7.5);
        this.fx = a.x; this.fy = a.y; // dirección en el mundo (la usa la vista 3D)

        // Movimiento por ejes separados: permite deslizarse por paredes y muebles
        const nx = this.x + a.x * speed * dt;
        if (!world.collides(this.box(nx, this.y))) this.x = nx;
        const ny = this.y + a.y * speed * dt;
        if (!world.collides(this.box(this.x, ny))) this.y = ny;
      } else {
        this.anim = 0;
      }
    }

    draw(g) {
      G.drawCharacter(g, this.x, this.y, this.dir, this.anim, this.moving, G.palettes.player);
    }
  }

  G.Player = Player;
})();
