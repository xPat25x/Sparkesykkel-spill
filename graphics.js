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
      this.interval = 0;
    }
    // A warm-up begins at the lightest level. Only measured rendering and
    // actual frame gaps permit cosmetic upgrades. No coupling to play time.
    observe(frameGap, renderCost) {
      this.frames++;
      this.lastCost = Math.max(0, renderCost || 0);
      if (this.mode !== "auto") return;
      if (this.cooldown > 0) this.cooldown--;
      const slow = renderCost > 12 || frameGap > (this.interval ? 46 : 29);
      if (slow) { this.bad++; this.good = 0; }
      else if (renderCost < 8 && frameGap <= (this.interval ? 40 : 22)) { this.good++; this.bad = Math.max(0,this.bad-1); }
      else { this.good = 0; this.bad = Math.max(0,this.bad-1); }
      if (this.bad >= 4) {
        if (this.level > 0) this.level--;
        else if (this.frames > 6 && renderCost > 15) this.interval = 1000/30;
        this.bad = 0; this.good = 0; this.cooldown = 120;
      } else if (this.cooldown === 0 && this.good >= 180) {
        if (this.interval) this.interval = 0;
        else this.level = Math.min(2,this.level+1);
        this.good = 0;
        this.cooldown = 120;
      }
    }
    shouldRender(timestamp) {
      if (this.lastRender === null || this.interval === 0 || timestamp-this.lastRender+1 >= this.interval) {
        this.lastRender = timestamp;
        return true;
      }
      return false;
    }
    get detail(){ return ["light","balanced","high"][this.level]; }
    get shadow(){ return this.level===2 ? 1 : 0; }
    get particleStride(){ return [3,2,1][this.level]; }
  }
  if(typeof module!=="undefined"&&module.exports)module.exports=GraphicsBudget;
  else root.DeathtripGraphics=GraphicsBudget;
})(globalThis);
