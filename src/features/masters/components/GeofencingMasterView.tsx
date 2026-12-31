import { useCallback, useEffect, useState } from "react";
import {
  Crosshair,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  buildGoogleMapsUrl,
  formatDistanceLabel,
  geofencesService,
  parseCoordsFromText,
  type GeofenceLocationDto,
} from "../services/geofences.service";

const RADIUS_PRESETS = [50, 100, 250, 500, 1000];

export function GeofencingMasterView() {
  const [rows, setRows] = useState<GeofenceLocationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GeofenceLocationDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radiusMeters, setRadiusMeters] = useState("100");
  const [isActive, setIsActive] = useState(true);
  const [mapPaste, setMapPaste] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await geofencesService.list(search);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load geofencing locations");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCode("");
    setAddress("");
    setDescription("");
    setLatitude("");
    setLongitude("");
    setRadiusMeters("100");
    setIsActive(true);
    setMapPaste("");
    setDialogOpen(true);
  };

  const openEdit = (row: GeofenceLocationDto) => {
    setEditing(row);
    setName(row.name);
    setCode(row.code);
    setAddress(row.address ?? "");
    setDescription(row.description ?? "");
    setLatitude(row.latitude === null ? "" : String(row.latitude));
    setLongitude(row.longitude === null ? "" : String(row.longitude));
    setRadiusMeters(String(row.radiusMeters || 100));
    setIsActive(row.isActive);
    setMapPaste("");
    setDialogOpen(true);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);

    const onSuccess = (pos: GeolocationPosition) => {
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
      setLocating(false);
      toast.success(`Captured current GPS (±${Math.round(pos.coords.accuracy)} m)`);
    };

    const onError = (err: GeolocationPositionError) => {
      setLocating(false);
      const msg =
        err.code === 1
          ? "Location permission denied. Allow location access in browser settings."
          : err.code === 3
            ? "Location request timed out. Try again or paste a Google Maps link."
            : err.message || "Could not capture current location.";
      toast.error(msg);
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(onSuccess, onError, {
            enableHighAccuracy: false,
            timeout: 12000,
            maximumAge: 60000,
          });
          return;
        }
        onError(err);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  };

  const handleParsePaste = (value: string) => {
    setMapPaste(value);
    const parsed = parseCoordsFromText(value);
    if (parsed) {
      setLatitude(parsed.latitude.toFixed(6));
      setLongitude(parsed.longitude.toFixed(6));
      toast.success("Coordinates extracted from link!");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Location name is required.");
      return;
    }
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const radNum = Number(radiusMeters);
    if (!editing?.isEverywhere) {
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90 || latitude.trim() === "") {
        toast.error("Enter a valid latitude (-90 to 90).");
        return;
      }
      if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180 || longitude.trim() === "") {
        toast.error("Enter a valid longitude (-180 to 180).");
        return;
      }
      if (!Number.isFinite(radNum) || radNum < 10 || radNum > 50000) {
        toast.error("Radius must be between 10 and 50,000 meters.");
        return;
      }
    }

    setSaving(true);
    try {
      if (editing) {
        await geofencesService.update(editing.id, {
          name: name.trim(),
          description: description.trim() || null,
          ...(editing.isEverywhere
            ? {}
            : {
                address: address.trim() || null,
                latitude: latNum,
                longitude: lngNum,
                radiusMeters: Math.round(radNum),
                isActive,
              }),
        });
        toast.success("Geofence location updated.");
      } else {
        await geofencesService.create({
          code: code.trim() || undefined,
          name: name.trim(),
          description: description.trim() || null,
          address: address.trim() || null,
          latitude: latNum,
          longitude: lngNum,
          radiusMeters: Math.round(radNum),
          isActive,
        });
        toast.success("Geofence location created.");
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save geofence location");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: GeofenceLocationDto) => {
    if (row.isEverywhere) return;
    if (!window.confirm(`Delete geofence location "${row.name}"?`)) return;
    try {
      await geofencesService.remove(row.id);
      toast.success("Geofence location deleted.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete geofence location");
    }
  };

  const previewUrl = buildGoogleMapsUrl(
    latitude.trim() ? Number(latitude) : null,
    longitude.trim() ? Number(longitude) : null,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search geofence locations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1.5 h-9">
          <Plus className="h-4 w-4" />
          Add Geofence Location
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading geofence locations...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {rows.map((row) => {
            const mapUrl = buildGoogleMapsUrl(row.latitude, row.longitude);
            return (
              <Card
                key={row.id}
                className={
                  row.isEverywhere
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-border/70"
                }
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {row.isEverywhere ? (
                          <Globe className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <MapPin className="h-4 w-4 text-primary shrink-0" />
                        )}
                        <h4 className="font-semibold text-sm truncate">{row.name}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {row.code}
                        </Badge>
                        {row.isEverywhere && (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                            Default · Unrestricted
                          </Badge>
                        )}
                        {!row.isActive && (
                          <Badge variant="secondary" className="text-[10px]">
                            Inactive
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEdit(row)}
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {!row.isEverywhere && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => void handleDelete(row)}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {row.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{row.description}</p>
                  )}

                  {row.isEverywhere ? (
                    <div className="text-xs text-emerald-800/90 bg-emerald-100/60 rounded-lg px-2.5 py-1.5">
                      Staff assigned here can punch in/out anywhere; GPS coordinates are still captured.
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {row.address && (
                        <div className="text-muted-foreground truncate">{row.address}</div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          Radius: {formatDistanceLabel(row.radiusMeters)}
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Users className="h-3.5 w-3.5" />
                          {row.assignedStaffCount} staff
                        </span>
                      </div>
                      {mapUrl && (
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline font-mono text-[11px]"
                        >
                          {row.latitude?.toFixed(5)}, {row.longitude?.toFixed(5)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.name}` : "Add Geofence Location"}
            </DialogTitle>
            <DialogDescription>
              Define the center GPS coordinates and allowed punch-in/out radius in meters.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Location Name *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Main Head Office"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Auto"
                  disabled={Boolean(editing)}
                  className="font-mono"
                />
              </div>
            </div>

            {!editing?.isEverywhere && (
              <>
                <div className="space-y-1.5">
                  <Label className="flex items-center justify-between gap-2">
                    <span>Paste Google Maps Link or Coords</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleUseCurrentLocation}
                      disabled={locating}
                      className="h-7 gap-1 text-[11px]"
                    >
                      {locating ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Crosshair className="h-3 w-3" />
                      )}
                      Use My Location
                    </Button>
                  </Label>
                  <Input
                    value={mapPaste}
                    onChange={(e) => handleParsePaste(e.target.value)}
                    placeholder="Paste Maps URL or 17.385044, 78.486671"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Latitude *</Label>
                    <Input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="17.385044"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Longitude *</Label>
                    <Input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="78.486671"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Allowed Radius (meters) *</Label>
                    {previewUrl && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        Preview on Map
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <Input
                    type="number"
                    min={10}
                    max={50000}
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(e.target.value)}
                    required
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {RADIUS_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRadiusMeters(String(preset))}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                          Number(radiusMeters) === preset
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted/40 text-muted-foreground border-border hover:bg-muted"
                        }`}
                      >
                        {preset >= 1000 ? `${preset / 1000} km` : `${preset} m`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Address / Landmark</Label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, area, landmark"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label>Notes / Description</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note for staff and admins"
              />
            </div>

            {!editing?.isEverywhere && (
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label className="text-xs font-medium">Active for assignment</Label>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Location"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
