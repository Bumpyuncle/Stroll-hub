/* eslint-disable @next/next/no-img-element -- a small admin preview of an uploaded photo */
type Props = { currentUrl?: string | null; errors?: string[] };

// File input for a room or event photo, with the current photo and a remove option.
export default function ImageField({ currentUrl, errors }: Props) {
  return (
    <div>
      <label htmlFor="image" className="label">
        Photo <span className="font-normal text-muted">(JPG, PNG or WebP, max 4 MB)</span>
      </label>
      {currentUrl && (
        <div className="mb-3 flex items-center gap-4">
          <img src={currentUrl} alt="Current photo" className="h-20 w-32 rounded-md border border-border object-cover" />
          <label className="flex items-center gap-2 text-[15px]">
            <input type="checkbox" name="removeImage" className="h-4 w-4 accent-primary" />
            Remove photo
          </label>
        </div>
      )}
      <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="input" />
      {errors && <p className="mt-1 text-sm text-danger">{errors[0]}</p>}
    </div>
  );
}
