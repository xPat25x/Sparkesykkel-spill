/* Presentation budget only. Fixed-step simulation never depends on quality. */
(function(root){
  class GraphicsBudget {
    constructor(mode = "auto") { this.setMode(mode); }
    setMode(mode) {
      this.mode = ["auto","light","high"].includes(mode) ? mode : "auto";
      this.reset();
    }
    reset() {
      this.level = this.mode === "high" ? 2 : 0;
      this.cooldown = 0;
      this.good = 0;
      this.bad = 0;
      this.frames = 0;
      this.lastRender = null;
      this.lastCost = 0;
      this.interval = 1000 / 60;
      this.nextRender = null;
      this.degraded = false;
    }
    // A warm-up begins at the lightest level. Only measured rendering and
    // actual frame gaps permit cosmetic upgrades. No coupling to play time.
    observe(frameGap, renderCost) {
      this.frames++;
      this.lastCost = Math.max(0, renderCost || 0);
      if (this.mode !== "auto") return;
      if (this.cooldown > 0) this.cooldown--;
      const slow = renderCost > 12 || frameGap > 29;
      if (slow) { this.bad++; this.good = 0; }
      else if (renderCost < 8 && frameGap <= 23) { this.good++; this.bad = Math.max(0,this.bad-1); }
      else { this.good = 0; this.bad = Math.max(0,this.bad-1); }
      // Adjust only visual detail, never the target frame rate. If a raised
      // level proves expensive, keep the lower level for the rest of this run.
      if (this.bad >= 6) {
        if (this.level > 0) { this.level--; this.degraded = true; }
        this.bad = 0; this.good = 0; this.cooldown = 480;
      } else if (!this.degraded && this.cooldown === 0 && this.good >= 480 && this.level < 2) {
        this.level++;
        this.good = 0;
        this.cooldown = 480;
      }
    }
    shouldRender(timestamp) {
      if (!Number.isFinite(timestamp)) return false;
      if (this.lastRender === null || this.nextRender === null) {
        this.lastRender = timestamp;
        this.nextRender = timestamp + this.interval;
        return true;
      }
      // Phase-based 60 Hz pacing avoids 60 -> 30 switches and cumulative
      // drift on 120/144 Hz displays. At low FPS, draw every available frame.
      if (timestamp + 2 < this.nextRender) return false;
      this.lastRender = timestamp;
      this.nextRender += this.interval;
      if (this.nextRender <= timestamp) this.nextRender = timestamp + this.interval;
      return true;
    }
    get detail(){ return ["light","balanced","high"][this.level]; }
    get shadow(){ return this.level===2 ? 1 : 0; }
    get particleStride(){ return [3,2,1][this.level]; }
  }
  if(typeof module!=="undefined"&&module.exports)module.exports=GraphicsBudget;
  else root.DeathtripGraphics=GraphicsBudget;
})(globalThis);
