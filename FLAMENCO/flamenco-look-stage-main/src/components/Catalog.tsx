import { useEffect, useState } from "react";
import { Heart, MapPin, MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import placeholderImage from "@/assets/product-traje-coral.jpg";
import { supabase } from "@/integrations/supabase/client";

type Listing = {
  id: string;
  title: string;
  price_cents: number;
  category: string;
  size: string | null;
  color: string | null;
  location: string | null;
  condition: "new" | "like_new" | "good";
  status: "published";
  imageUrl?: string | null;
  imageAlt?: string | null;
  images?: ListingGalleryImage[];
};

type ListingImage = {
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
};

type ListingGalleryImage = {
  url: string;
  alt: string;
  sortOrder: number;
  storagePath: string;
};

const conditionLabels: Record<Listing["condition"], string> = {
  new: "Nuevo",
  like_new: "Como nuevo",
  good: "Buen estado",
};

const conditionValues: Record<string, Listing["condition"]> = {
  Nuevo: "new",
  "Como nuevo": "like_new",
  "Buen estado": "good",
};

const rangosPrecio = ["Todos", "Hasta 50€", "50€ - 150€", "150€ - 300€", "Más de 300€"];
const orderOptions = [
  { value: "recent", label: "Más recientes" },
  { value: "price_asc", label: "Precio: menor a mayor" },
  { value: "price_desc", label: "Precio: mayor a menor" },
] as const;

type OrderOption = (typeof orderOptions)[number]["value"];

const priceRangeInCents = (range: string) => {
  if (range === "Hasta 50€") return { max: 5000 };
  if (range === "50€ - 150€") return { min: 5001, max: 15000 };
  if (range === "150€ - 300€") return { min: 15001, max: 30000 };
  if (range === "Más de 300€") return { min: 30001 };
  return {};
};

const FilterPills = ({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) => (
  <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap">
    {items.map((it) => (
      <button
        key={it}
        onClick={() => onChange(it)}
        className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-smooth ${
          value === it
            ? "bg-foreground text-background border-foreground"
            : "bg-card text-foreground/70 border-border hover:border-foreground/40"
        }`}
      >
        {it}
      </button>
    ))}
  </div>
);

export const Catalog = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<OrderOption>("recent");
  const [cat, setCat] = useState("Todas");
  const [talla, setTalla] = useState("Todas");
  const [estado, setEstado] = useState("Todos");
  const [color, setColor] = useState("Todos");
  const [precio, setPrecio] = useState("Todos");
  const [filterOptions, setFilterOptions] = useState({
    categorias: ["Todas"],
    tallas: ["Todas"],
    estados: ["Todos"],
    colores: ["Todos"],
  });

  useEffect(() => {
    const loadFilterOptions = async () => {
      const { data, error } = await (supabase as any)
        .from("listings")
        .select("category,size,color,condition")
        .eq("status", "published");

      if (error) {
        toast.error(error.message);
        return;
      }

      const rows = (data || []) as Pick<Listing, "category" | "size" | "color" | "condition">[];
      setFilterOptions({
        categorias: ["Todas", ...Array.from(new Set(rows.map((p) => p.category).filter(Boolean)))],
        tallas: ["Todas", ...Array.from(new Set(rows.map((p) => p.size).filter(Boolean)))],
        estados: ["Todos", ...Array.from(new Set(rows.map((p) => conditionLabels[p.condition])))],
        colores: ["Todos", ...Array.from(new Set(rows.map((p) => p.color).filter(Boolean)))],
      });
    };

    loadFilterOptions();
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id || null);
      if (!session?.user.id) {
        setFavoriteIds(new Set());
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const loadListings = async () => {
      setLoading(true);

      let query = (supabase as any)
        .from("listings")
        .select("id,title,price_cents,category,size,color,location,condition,status,published_at,listing_images(storage_path,alt_text,sort_order)")
        .eq("status", "published");

      const searchTerm = search.trim().replace(/[%_,]/g, " ");
      if (searchTerm) {
        query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
      }

      if (cat !== "Todas") query = query.eq("category", cat);
      if (talla !== "Todas") query = query.eq("size", talla);
      if (estado !== "Todos") query = query.eq("condition", conditionValues[estado]);
      if (color !== "Todos") query = query.eq("color", color);

      const range = priceRangeInCents(precio);
      if (range.min !== undefined) query = query.gte("price_cents", range.min);
      if (range.max !== undefined) query = query.lte("price_cents", range.max);

      if (order === "price_asc") {
        query = query.order("price_cents", { ascending: true });
      } else if (order === "price_desc") {
        query = query.order("price_cents", { ascending: false });
      } else {
        query = query.order("published_at", { ascending: false });
      }

      const { data, error } = await query;

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      const rows = (data || []) as (Listing & { listing_images?: ListingImage[] })[];
      const imagePaths = rows
        .map((listing) => [...(listing.listing_images || [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.storage_path)
        .filter(Boolean) as string[];

      const signedUrls = new Map<string, string>();

      if (imagePaths.length > 0) {
        const { data: signedData, error: signedError } = await supabase.storage
          .from("listing-images")
          .createSignedUrls(imagePaths, 60 * 60);

        if (signedError) {
          toast.error(signedError.message);
        } else {
          signedData?.forEach((signed) => {
            if (signed.path && signed.signedUrl) {
              signedUrls.set(signed.path, signed.signedUrl);
            }
          });
        }
      }

      const mappedListings = rows.map(({ listing_images, ...listing }) => {
        const images = [...(listing_images || [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((image) => ({
            url: signedUrls.get(image.storage_path) || "",
            alt: image.alt_text || listing.title,
            sortOrder: image.sort_order,
            storagePath: image.storage_path,
          }))
          .filter((image) => image.url);
        const firstImage = images[0];

        return {
          ...listing,
          images,
          imageUrl: firstImage?.url || null,
          imageAlt: firstImage?.alt || listing.title,
        };
      });

      setListings(mappedListings);

      if (userId && mappedListings.length > 0) {
        const { data: favoritesData, error: favoritesError } = await (supabase as any)
          .from("favorites")
          .select("listing_id")
          .eq("user_id", userId)
          .in("listing_id", mappedListings.map((listing) => listing.id));

        if (favoritesError) {
          toast.error(favoritesError.message);
        } else {
          setFavoriteIds(new Set((favoritesData || []).map((favorite: { listing_id: string }) => favorite.listing_id)));
        }
      } else {
        setFavoriteIds(new Set());
      }

      setLoading(false);
    };

    loadListings();
  }, [search, cat, talla, estado, color, precio, order, userId]);

  const toggleFavorite = async (listingId: string) => {
    if (!userId) {
      toast.error("Inicia sesión para guardar favoritos.");
      navigate("/auth");
      return;
    }

    const isFavorite = favoriteIds.has(listingId);
    const nextFavorites = new Set(favoriteIds);

    if (isFavorite) {
      nextFavorites.delete(listingId);
      setFavoriteIds(nextFavorites);

      const { error } = await (supabase as any)
        .from("favorites")
        .delete()
        .eq("user_id", userId)
        .eq("listing_id", listingId);

      if (error) {
        nextFavorites.add(listingId);
        setFavoriteIds(new Set(nextFavorites));
        toast.error(error.message);
        return;
      }

      toast.success("Quitado de favoritos.");
      return;
    }

    nextFavorites.add(listingId);
    setFavoriteIds(nextFavorites);

    const { error } = await (supabase as any).from("favorites").insert({
      user_id: userId,
      listing_id: listingId,
    });

    if (error) {
      nextFavorites.delete(listingId);
      setFavoriteIds(new Set(nextFavorites));
      toast.error(error.message);
      return;
    }

    toast.success("Guardado en favoritos.");
  };

  const formatPrice = (priceCents: number) =>
    new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: priceCents % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(priceCents / 100);

  const wa = (listing: Listing) => {
    const message = `Hola, te escribo desde Faralaes.

Me interesa este artículo:

${listing.title}
Precio: ${formatPrice(listing.price_cents)}€
Talla: ${listing.size || "Única"}
Ubicación: ${listing.location || "Sin ubicación"}

¿Sigue disponible?`;

    return `https://wa.me/34633195730?text=${encodeURIComponent(message)}`;
  };

  return (
    <section id="catalogo" className="py-16 md:py-28 bg-secondary/40">
      <div className="container">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
          <div>
            <span className="text-primary text-sm font-medium uppercase tracking-widest">Catálogo</span>
            <h2 className="font-serif text-3xl md:text-5xl mt-3">Prendas seleccionadas a mano</h2>
          </div>
          <p className="text-muted-foreground text-sm md:max-w-xs">
            Mostrando {listings.length} prendas publicadas. Contacta directamente con la vendedora.
          </p>
        </div>

        <div className="space-y-3 mb-10">
          <div className="grid md:grid-cols-[1fr_240px] gap-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por título o descripción"
              className="w-full rounded-full border border-input bg-card px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
            <select
              value={order}
              onChange={(event) => setOrder(event.target.value as OrderOption)}
              className="w-full rounded-full border border-input bg-card px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40"
            >
              {orderOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <FilterPills items={filterOptions.categorias} value={cat} onChange={setCat} />
          <div className="grid md:grid-cols-2 gap-3">
            <FilterPills items={filterOptions.tallas} value={talla} onChange={setTalla} />
            <FilterPills items={filterOptions.estados} value={estado} onChange={setEstado} />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <FilterPills items={filterOptions.colores} value={color} onChange={setColor} />
            <FilterPills items={rangosPrecio} value={precio} onChange={setPrecio} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-7">
          {listings.map((p) => (
            <article
              key={p.id}
              onClick={() => navigate(`/producto/${p.id}`)}
              className="group bg-card rounded-2xl overflow-hidden border border-border/60 hover:shadow-soft transition-smooth cursor-pointer"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/producto/${p.id}`);
                }
              }}
            >
              <div className="aspect-[4/5] overflow-hidden bg-muted relative">
                <img
                  src={p.imageUrl || placeholderImage}
                  alt={p.imageAlt || p.title}
                  loading="lazy"
                  width={800}
                  height={1000}
                  className="w-full h-full object-cover group-hover:scale-105 transition-smooth duration-700"
                />
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleFavorite(p.id);
                  }}
                  className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center shadow-soft transition-smooth ${
                    favoriteIds.has(p.id)
                      ? "bg-primary text-primary-foreground"
                      : "bg-background/90 text-foreground hover:bg-primary hover:text-primary-foreground"
                  }`}
                  aria-label={favoriteIds.has(p.id) ? "Quitar de favoritos" : "Guardar favorito"}
                >
                  <Heart className={`w-5 h-5 ${favoriteIds.has(p.id) ? "fill-current" : ""}`} />
                </button>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="font-serif text-lg leading-snug">{p.title}</h3>
                  <div className="font-serif text-xl text-primary whitespace-nowrap">{Math.round(p.price_cents / 100)}€</div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mb-3">
                  <span>Talla {p.size || "Única"}</span>
                  <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                  <span>{conditionLabels[p.condition]}</span>
                  <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{p.location || "Sin ubicación"}</span>
                </div>
                <a
                  href={wa(p)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:bg-primary-deep transition-smooth"
                >
                  <MessageCircle className="w-4 h-4" /> Me interesa por WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>

        {!loading && listings.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            No hay prendas que coincidan con la búsqueda o los filtros.
          </div>
        )}

        {loading && (
          <div className="text-center py-16 text-muted-foreground">
            Cargando prendas...
          </div>
        )}
      </div>
    </section>
  );
};
