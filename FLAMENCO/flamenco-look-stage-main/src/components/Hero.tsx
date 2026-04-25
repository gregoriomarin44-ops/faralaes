import heroImg from "@/assets/hero-flamenca.jpg";
import { ArrowRight, Sparkles } from "lucide-react";

export const Hero = () => (
  <section className="relative overflow-hidden bg-gradient-cream">
    <div className="container py-12 md:py-24 grid md:grid-cols-2 gap-10 md:gap-16 items-center">
      <div className="animate-fade-up order-2 md:order-1">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" /> El primer marketplace de moda flamenca
        </span>
        <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl leading-[1.05] text-foreground text-balance mb-6">
          Compra y vende ropa flamenca <em className="text-primary not-italic md:italic">sin complicarte</em>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-xl text-balance">
          Trajes, faldas, blusas, mantones, flores, zapatos y complementos flamencos en un solo lugar. Hecho por y para flamencas.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <a href="#vender" className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-primary text-primary-foreground font-medium shadow-coral hover:bg-primary-deep transition-smooth">
            Quiero vender mi traje
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-smooth" />
          </a>
          <a href="#catalogo" className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-foreground text-background font-medium hover:bg-foreground/85 transition-smooth">
            Quiero ver el catálogo
          </a>
        </div>
        <div className="flex items-center gap-6 mt-10 pt-8 border-t border-border/60">
          <div>
            <div className="font-serif text-2xl md:text-3xl text-foreground">+120</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Prendas</div>
          </div>
          <div>
            <div className="font-serif text-2xl md:text-3xl text-foreground">4</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Provincias</div>
          </div>
          <div>
            <div className="font-serif text-2xl md:text-3xl text-foreground">100%</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Revisado</div>
          </div>
        </div>
      </div>
      <div className="relative order-1 md:order-2">
        <div className="absolute -inset-4 bg-gradient-coral opacity-20 blur-3xl rounded-full" />
        <div className="relative aspect-[4/5] rounded-2xl overflow-hidden shadow-soft">
          <img src={heroImg} alt="Traje de flamenca granate con lunares blancos" width={1080} height={1350} className="w-full h-full object-cover" />
        </div>
        <div className="hidden md:block absolute -bottom-6 -left-6 bg-card rounded-2xl px-5 py-4 shadow-soft animate-float">
          <div className="text-xs text-muted-foreground">Última publicada</div>
          <div className="font-serif text-lg">Traje granate · Sevilla</div>
        </div>
      </div>
    </div>
  </section>
);
