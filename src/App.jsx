import React, { useEffect, useState } from "react";
import { api, ApiError } from "./api";

const categories = [{ path: "sarees", label: "Sarees" }, { path: "suits", label: "Suits" }, { path: "suit-pieces", label: "Suit piece" }, { path: "panties", label: "Panties" }, { path: "bras", label: "Bras" }, { path: "dupattas", label: "Dupattas" }];
const matchingCategories = new Set(["sarees", "suits", "panties", "bras", "dupattas"]);
const suitSizes = ["S", "M", "L", "XL", "XXL", "3XL", "4XL"];
const blankProduct = { smallOverlayText: "", title: "", description: "", smallDescription: "", color: "", colorHexacode: "#000000", fabricType: "", size: "", price: "", discount: "0", purpose: "", isFeatured: false, productNumber: "0" };

function Login({ onAuthenticated }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function login(event) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const data = await api("/api/auth/login", { method: "POST", body: { username, password } });
      onAuthenticated(data.token);
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  return <main className="login-shell"><section className="login-card"><p className="eyebrow">CLOTHING STORE</p><h1>Admin portal</h1><p className="muted">Manage your clothing catalogue securely.</p>
    <form onSubmit={login}><label>Username<input value={username} onChange={e => setUsername(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label><button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form>
    {message && <p className="error">{message}</p>}</section></main>;
}

function ProductForm({ product, category, onSave, onCancel, saving }) {
  const [values, setValues] = useState(product || blankProduct);
  const [image, setImage] = useState(null);
  const change = event => setValues({ ...values, [event.target.name]: event.target.value });
  function submit(event) { event.preventDefault(); onSave(values, image); }
  const fields = [["smallOverlayText", "Overlay text"], ["title", "Title"], ["smallDescription", "Short description"], ["color", "Color"], ["colorHexacode", "Color hex code"], ["fabricType", "Fabric type"], ["size", "Size"], ["price", "Price"], ["discount", "Discount (%)"], ["purpose", "Purpose"], ["productNumber", "Product number"]];
  return <div className="modal-backdrop"><section className="modal"><header><h2>{product?.id ? "Edit product" : "Add product"}</h2><button className="icon-button" onClick={onCancel}>×</button></header><form onSubmit={submit} className="product-form">
    {fields.map(([name, label]) => <label key={name}>{label}{name === "size" && category === "suits" ? <select name="size" value={values.size ?? ""} onChange={change} required><option value="">Select suit size</option>{suitSizes.map(size => <option key={size} value={size}>{size}</option>)}</select> : <input name={name} type={name === "price" || name === "discount" || name === "productNumber" ? "number" : "text"} min={name === "price" || name === "discount" || name === "productNumber" ? "0" : undefined} step={name === "price" || name === "discount" ? "0.01" : undefined} value={values[name] ?? ""} onChange={change} required />}</label>)}
    <label>Featured product<input name="isFeatured" type="checkbox" checked={Boolean(values.isFeatured)} onChange={event => setValues({ ...values, isFeatured: event.target.checked })} /></label>
    <label className="wide">Description<textarea name="description" value={values.description ?? ""} onChange={change} required /></label>
    <label className="wide">Product image {product?.id && "(leave empty to keep current image)"}<input type="file" accept="image/jpeg,image/png,image/webp" required={!product?.id} onChange={event => setImage(event.target.files[0])} /></label>
    <div className="modal-actions wide"><button type="button" className="secondary" onClick={onCancel}>Cancel</button><button disabled={saving}>{saving ? "Saving…" : "Save product"}</button></div>
  </form></section></div>;
}

const suitPartTypes = [
  { value: "salwar", label: "Salwar" },
  { value: "payzama", label: "Payzama" },
  { value: "dupatta", label: "Dupatta" }
];

function SuitPartsManager({ suit, token, onClose, onError }) {
  const [parts, setParts] = useState([]);
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  async function loadParts() {
    setLoading(true);
    try { setParts(await api(`/api/suits/${suit.id}/parts`, { token })); }
    catch (error) { onError(error); } finally { setLoading(false); }
  }
  useEffect(() => { loadParts(); }, [suit.id]);

  async function savePart(type) {
    const image = files[type];
    if (!image) return onError(new Error(`Choose a ${type} image first`));
    const existing = parts.find(part => String(part.partType).toLowerCase() === type);
    const form = new FormData(); form.append("image", image);
    setSaving(type);
    try {
      await api(`/api/suits/${suit.id}/parts${existing ? `/${existing.id}` : `?partType=${type}`}`, {
        method: existing ? "PUT" : "POST", body: form, token
      });
      setFiles({ ...files, [type]: null }); await loadParts();
    } catch (error) { onError(error); } finally { setSaving(""); }
  }

  async function removePart(part) {
    if (!window.confirm(`Remove the ${String(part.partType).toLowerCase()} from “${suit.title}”?`)) return;
    try { await api(`/api/suits/${suit.id}/parts/${part.id}`, { method: "DELETE", token }); await loadParts(); }
    catch (error) { onError(error); }
  }

  return <div className="modal-backdrop"><section className="modal parts-modal"><header><div><p className="eyebrow">SUIT PARTS</p><h2>{suit.title}</h2></div><button className="icon-button" onClick={onClose}>×</button></header>
    <p className="muted">Upload separate images for the parts belonging to this suit. Each part is linked to this suit record.</p>
    {loading ? <p className="muted">Loading suit parts…</p> : <div className="parts-list">{suitPartTypes.map(type => {
      const existing = parts.find(part => String(part.partType).toLowerCase() === type.value);
      return <div className="part-row" key={type.value}><div className="part-preview">{existing ? <img src={existing.imageLink} alt={`${type.label} for ${suit.title}`} /> : <span>No image</span>}</div><div className="part-fields"><div><h3>{type.label}</h3><p className="muted">{existing ? "Replace the uploaded image or keep it as-is." : "No image uploaded yet."}</p></div><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFiles({ ...files, [type.value]: event.target.files[0] })} /><div className="part-actions">{existing && <button type="button" className="danger" onClick={() => removePart(existing)}>Remove</button>}<button type="button" disabled={saving === type.value || !files[type.value]} onClick={() => savePart(type.value)}>{saving === type.value ? "Uploading…" : existing ? "Replace image" : "Upload image"}</button></div></div></div>;
    })}</div>}
    <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Done</button></div>
  </section></div>;
}

function MatchingManager({ product, category, token, onClose, onError }) {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState({ size: product.size || "", color: product.color || "", colorHexaCode: product.colorHexacode || "#000000", image: null });
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  async function loadItems() {
    setLoading(true);
    try { setItems(await api(`/api/${category}/${product.id}/matching`, { token })); }
    catch (error) { onError(error); } finally { setLoading(false); }
  }
  useEffect(() => { loadItems(); }, [category, product.id]);

  async function addItem(event) {
    event.preventDefault();
    if (!draft.image) return onError(new Error("Choose a matching item image first"));
    const form = new FormData(); form.append("size", draft.size); form.append("color", draft.color); form.append("colorHexaCode", draft.colorHexaCode); form.append("image", draft.image);
    setSaving("new");
    try { await api(`/api/${category}/${product.id}/matching`, { method: "POST", body: form, token }); setDraft({ ...draft, image: null }); await loadItems(); event.target.reset(); }
    catch (error) { onError(error); } finally { setSaving(""); }
  }

  async function replaceItem(item) {
    if (!files[item.id]) return onError(new Error("Choose a replacement image first"));
    const form = new FormData(); form.append("size", item.size); form.append("color", item.color); form.append("colorHexaCode", item.colorHexaCode || "#000000"); form.append("image", files[item.id]);
    setSaving(String(item.id));
    try { await api(`/api/${category}/${product.id}/matching/${item.id}`, { method: "PUT", body: form, token }); setFiles({ ...files, [item.id]: null }); await loadItems(); }
    catch (error) { onError(error); } finally { setSaving(""); }
  }

  async function removeItem(item) {
    if (!window.confirm(`Remove this matching ${category.slice(0, -1)} from “${product.title}”?`)) return;
    try { await api(`/api/${category}/${product.id}/matching/${item.id}`, { method: "DELETE", token }); await loadItems(); }
    catch (error) { onError(error); }
  }

  return <div className="modal-backdrop"><section className="modal matching-modal"><header><div><p className="eyebrow">MATCHING {category.toUpperCase()}</p><h2>{product.title}</h2></div><button className="icon-button" onClick={onClose}>×</button></header>
    <p className="muted">Add one or more matching {category} items linked to this product.</p>
    <form className="matching-add-form" onSubmit={addItem}><label>Size<input value={draft.size} onChange={event => setDraft({ ...draft, size: event.target.value })} required /></label><label>Color<input value={draft.color} onChange={event => setDraft({ ...draft, color: event.target.value })} required /></label><label>Color hex code<input type="text" value={draft.colorHexaCode} onChange={event => setDraft({ ...draft, colorHexaCode: event.target.value })} placeholder="#FF5733" pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$" maxLength="7" required /></label><label className="wide">Image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setDraft({ ...draft, image: event.target.files[0] })} required /></label><button className="wide" disabled={saving === "new"}>{saving === "new" ? "Uploading…" : "Upload matching item"}</button></form>
    {loading ? <p className="muted">Loading matching items…</p> : items.length === 0 ? <div className="empty compact-empty"><h3>No matching items yet</h3><p>Use the form above to add the first one.</p></div> : <div className="matching-list">{items.map(item => <div className="matching-row" key={item.id}><img src={item.imageLink} alt={`Matching ${category} for ${product.title}`} /><div><strong>{item.color}</strong><p className="muted">Size: {item.size} · <span className="color-chip" style={{ backgroundColor: item.colorHexaCode || "#000000" }} /> {item.colorHexaCode || "#000000"}</p><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFiles({ ...files, [item.id]: event.target.files[0] })} /><div className="part-actions"><button type="button" className="danger" onClick={() => removeItem(item)}>Remove</button><button type="button" disabled={saving === String(item.id) || !files[item.id]} onClick={() => replaceItem(item)}>{saving === String(item.id) ? "Replacing…" : "Replace image"}</button></div></div></div>)}</div>}
    <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Done</button></div>
  </section></div>;
}

function Dashboard({ token, onLogout }) {
  const [category, setCategory] = useState("sarees");
  const categoryLabel = categories.find(item => item.path === category)?.label || category;
  const [products, setProducts] = useState([]);
  const [pageInfo, setPageInfo] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [partsSuit, setPartsSuit] = useState(null);
  const [matchingProduct, setMatchingProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  async function load(page = 0) {
    setLoading(true); setError("");
    try {
      const data = await api(`/api/${category}?page=${page}&size=12&sort=id,desc`, { token });
      setProducts(data.content); setPageInfo(data);
    }
    catch (err) { handleError(err); } finally { setLoading(false); }
  }
  function handleError(err) {
    if (err instanceof ApiError && err.status === 401) { onLogout(); return; }
    setError(err.message);
  }
  useEffect(() => { load(0); }, [category]);
  async function save(values, image) {
    setSaving(true); setError("");
    const form = new FormData();
    Object.entries(values).filter(([key]) => key !== "id" && key !== "imageLink").forEach(([key, value]) => form.append(key, value));
    if (image) form.append("image", image);
    try {
      await api(`/api/${category}${editing?.id ? `/${editing.id}` : ""}`, { method: editing?.id ? "PUT" : "POST", body: form, token });
      setEditing(null); await load(pageInfo.number);
    } catch (err) { handleError(err); } finally { setSaving(false); }
  }
  async function remove(product) {
    if (!window.confirm(`Delete “${product.title}”?`)) return;
    try { await api(`/api/${category}/${product.id}`, { method: "DELETE", token }); await load(pageInfo.number); } catch (err) { handleError(err); }
  }
  async function logout() { try { await api("/api/auth/logout", { method: "POST", token }); } finally { onLogout(); } }
  return <main className="dashboard"><aside><div><p className="eyebrow">CLOTHING STORE</p><h1>Catalogue</h1></div><nav>{categories.map(item => <button key={item.path} className={category === item.path ? "active" : ""} onClick={() => setCategory(item.path)}>{item.label}</button>)}</nav><button className="logout" onClick={logout}>Sign out</button></aside>
    <section className="content"><header className="page-header"><div><p className="eyebrow">PRODUCT MANAGEMENT</p><h2>{categoryLabel}</h2><p className="muted">{pageInfo.totalElements} product{pageInfo.totalElements === 1 ? "" : "s"} stored</p></div><button onClick={() => setEditing({})}>+ Add {categoryLabel}</button></header>
    {error && <p className="error">{error}</p>}{loading ? <p className="muted">Loading products…</p> : products.length === 0 ? <div className="empty"><h3>No products yet</h3><p>Add your first {categoryLabel.toLowerCase()} to begin.</p></div> : <div className="products">{products.map(product => <article className="product-card" key={product.id}><img src={product.imageLink} alt={product.title} /><div className="product-info"><span>{product.smallOverlayText}</span><h3>{product.title}</h3><p>{product.smallDescription}</p><strong>₹{Number(product.price).toLocaleString("en-IN")}</strong>{Number(product.discount) > 0 && <em>{product.discount}% off</em>}<div><button className="secondary" onClick={() => setEditing(product)}>Edit</button>{category === "suits" && <button className="secondary" onClick={() => setPartsSuit(product)}>Parts</button>}{matchingCategories.has(category) && <button className="secondary" onClick={() => setMatchingProduct(product)}>Matching</button>}<button className="danger" onClick={() => remove(product)}>Delete</button></div></div></article>)}</div>}
    {!loading && pageInfo.totalPages > 1 && <div className="pagination"><button className="secondary" disabled={pageInfo.first} onClick={() => load(pageInfo.number - 1)}>← Previous</button><span>Page {pageInfo.number + 1} of {pageInfo.totalPages}</span><button className="secondary" disabled={pageInfo.last} onClick={() => load(pageInfo.number + 1)}>Next →</button></div>}
    </section>{editing && <ProductForm product={editing.id ? editing : null} category={category} onSave={save} onCancel={() => setEditing(null)} saving={saving} />}{partsSuit && <SuitPartsManager suit={partsSuit} token={token} onClose={() => setPartsSuit(null)} onError={handleError} />}{matchingProduct && <MatchingManager product={matchingProduct} category={category} token={token} onClose={() => setMatchingProduct(null)} onError={handleError} />}</main>;
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("adminToken"));
  const login = value => { sessionStorage.setItem("adminToken", value); setToken(value); };
  const logout = () => { sessionStorage.removeItem("adminToken"); setToken(null); };
  return token ? <Dashboard token={token} onLogout={logout} /> : <Login onAuthenticated={login} />;
}
