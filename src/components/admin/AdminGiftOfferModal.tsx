import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Gift,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  isSafeGiftImageUrl,
  slugifyGiftFieldKey,
  validateGiftFormFieldsDefinition,
} from '../../lib/giftValidation';
import { resolveGiftImageUrl } from '../../services/giftService';
import {
  deleteProductImage,
  replaceProductImage,
  uploadProductImage,
  validateProductImageFile,
} from '../../services/storageService';
import type {
  GiftFormField,
  GiftFormFieldType,
  GiftOffer,
  GiftOfferMutationInput,
} from '../../types/database';

interface AdminGiftOfferModalProps {
  initialOffer?: GiftOffer | null;
  defaultSortOrder?: number;
  readOnly: boolean;
  onClose: () => void;
  onSubmit: (
    input: GiftOfferMutationInput,
    offerId?: string
  ) => Promise<{ error: string | null }>;
}

interface EditableGiftFormField extends GiftFormField {
  _uid: string;
  _manualKey: boolean;
}

function createFieldUid(): string {
  return `fld_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function isStorageRelativePath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return (
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('/')
  );
}

export function AdminGiftOfferModal({
  initialOffer = null,
  defaultSortOrder = 0,
  readOnly,
  onClose,
  onSubmit,
}: AdminGiftOfferModalProps) {
  const { t } = useLanguage();
  const ga = t.gifts.admin;
  const isEditing = Boolean(initialOffer);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nameEn, setNameEn] = useState(initialOffer?.name_en ?? '');
  const [nameAr, setNameAr] = useState(initialOffer?.name_ar ?? '');
  const [benefitEn, setBenefitEn] = useState(initialOffer?.benefit_en ?? '');
  const [benefitAr, setBenefitAr] = useState(initialOffer?.benefit_ar ?? '');
  const [descriptionEn, setDescriptionEn] = useState(
    initialOffer?.description_en ?? ''
  );
  const [descriptionAr, setDescriptionAr] = useState(
    initialOffer?.description_ar ?? ''
  );
  const [imageUrl, setImageUrl] = useState(initialOffer?.image_url ?? '');
  const [processingTimeHours, setProcessingTimeHours] = useState(
    initialOffer ? String(initialOffer.processing_time_hours) : '72'
  );
  const [maxRequests, setMaxRequests] = useState(
    initialOffer?.max_requests !== null && initialOffer?.max_requests !== undefined
      ? String(initialOffer.max_requests)
      : ''
  );
  const [sortOrder, setSortOrder] = useState(
    initialOffer ? String(initialOffer.sort_order) : String(defaultSortOrder)
  );
  const [isActive, setIsActive] = useState(initialOffer?.is_active ?? true);

  const [formFields, setFormFields] = useState<EditableGiftFormField[]>(() =>
    (initialOffer?.form_fields ?? []).map((f) => ({
      ...f,
      _uid: createFieldUid(),
      _manualKey: true,
    }))
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const previewUrl = useMemo(() => {
    setPreviewFailed(false);
    return resolveGiftImageUrl(imageUrl || null);
  }, [imageUrl]);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    const validationError = validateProductImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setError(null);

    const trimmedExisting = imageUrl.trim();
    const result = isStorageRelativePath(trimmedExisting)
      ? await replaceProductImage(file, trimmedExisting, 'gifts')
      : await uploadProductImage(file, 'gifts');

    setUploading(false);

    if (result.error || !result.path) {
      setError(result.error || 'Failed to upload image to product-images bucket.');
      return;
    }

    setImageUrl(result.path);
  }

  async function handleRemoveImage() {
    if (readOnly) return;
    setError(null);
    const trimmed = imageUrl.trim();
    if (isStorageRelativePath(trimmed)) {
      setUploading(true);
      const res = await deleteProductImage(trimmed);
      setUploading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
    }
    setImageUrl('');
  }

  function handleAddField() {
    setFormFields((prev) => [
      ...prev,
      {
        _uid: createFieldUid(),
        _manualKey: false,
        key: '',
        label_en: '',
        label_ar: '',
        type: 'email',
        required: true,
        placeholder_en: '',
        placeholder_ar: '',
      },
    ]);
  }

  function handleRemoveField(uid: string) {
    setFormFields((prev) => prev.filter((f) => f._uid !== uid));
  }

  function handleMoveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= formFields.length) return;
    setFormFields((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function updateField(
    uid: string,
    patch: Partial<EditableGiftFormField>
  ) {
    setFormFields((prev) =>
      prev.map((field) => {
        if (field._uid !== uid) return field;
        const updated: EditableGiftFormField = { ...field, ...patch };
        if (
          patch.label_en !== undefined &&
          !updated._manualKey
        ) {
          updated.key = slugifyGiftFieldKey(patch.label_en);
        }
        return updated;
      })
    );
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    if (!nameEn.trim() || !nameAr.trim()) {
      setError('Both English and Arabic gift names are required.');
      return;
    }

    const trimmedImg = imageUrl.trim();
    if (trimmedImg && !isSafeGiftImageUrl(trimmedImg)) {
      setError('Image URL must be a valid HTTP(S) URL or storage path.');
      return;
    }

    const parsedHours = Number(processingTimeHours);
    if (!Number.isInteger(parsedHours) || parsedHours < 1) {
      setError('Processing time must be a whole number of at least 1 hour.');
      return;
    }

    let parsedMaxRequests: number | null = null;
    if (maxRequests.trim() !== '') {
      const numericMax = Number(maxRequests);
      if (!Number.isInteger(numericMax) || numericMax < 1) {
        setError('Maximum requests must be blank (unlimited) or a whole number of at least 1.');
        return;
      }
      parsedMaxRequests = numericMax;
    }

    const parsedSort = Number(sortOrder);
    if (!Number.isInteger(parsedSort)) {
      setError('Sort order must be a whole number.');
      return;
    }

    const cleanedFields: GiftFormField[] = formFields.map(
      ({ _uid: _ignoredUid, _manualKey: _ignoredManual, ...rest }) => rest
    );
    const fieldsValidation = validateGiftFormFieldsDefinition(cleanedFields);
    if (!fieldsValidation.valid) {
      setError(fieldsValidation.error || 'Please verify all dynamic form fields.');
      return;
    }

    setSaving(true);
    setError(null);

    const res = await onSubmit(
      {
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        description_en: descriptionEn.trim(),
        description_ar: descriptionAr.trim() || descriptionEn.trim(),
        benefit_en: benefitEn.trim(),
        benefit_ar: benefitAr.trim() || benefitEn.trim(),
        image_url: trimmedImg || null,
        form_fields: fieldsValidation.sanitized,
        processing_time_hours: parsedHours,
        max_requests: parsedMaxRequests,
        is_active: isActive,
        sort_order: parsedSort,
      },
      initialOffer?.id
    );

    setSaving(false);
    if (res.error) {
      setError(res.error);
    } else {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-offer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 id="gift-offer-modal-title" className="text-lg font-bold text-white min-w-0 break-words">
            {isEditing ? ga.offerModalEditTitle : ga.offerModalCreateTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.products.cancel}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {readOnly && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
            {t.admin.products.readOnlyNotice}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 break-words">
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-6">
          {/* Image Upload / URL Section */}
          <div className="rounded-xl border border-slate-800 bg-[#090C15] p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-24 w-full sm:w-36 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-[#101524] flex items-center justify-center">
                {previewUrl && !previewFailed ? (
                  <img
                    src={previewUrl}
                    alt={nameEn || 'Gift offer preview'}
                    onError={() => setPreviewFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Gift className="h-7 w-7 text-indigo-400/70" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    {ga.offerImageSectionTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 break-words">
                    {ga.offerImageHelper}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={readOnly || uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-600/25 disabled:opacity-45"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploading
                        ? t.admin.products.uploadingImage
                        : imageUrl.trim()
                        ? t.admin.products.replaceImage
                        : t.admin.products.uploadImage}
                    </span>
                  </button>

                  {imageUrl.trim() && (
                    <button
                      type="button"
                      disabled={readOnly || uploading}
                      onClick={handleRemoveImage}
                      className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.admin.products.removeImage}</span>
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={ga.offerImagePlaceholder}
                  className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#101524] px-3 font-mono text-base sm:text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Core Bilingual Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.nameEnLabel}
              </label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.nameArLabel}
              </label>
              <input
                type="text"
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.benefitEnLabel}
              </label>
              <input
                type="text"
                value={benefitEn}
                onChange={(e) => setBenefitEn(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.benefitArLabel}
              </label>
              <input
                type="text"
                dir="rtl"
                value={benefitAr}
                onChange={(e) => setBenefitAr(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.descriptionEnLabel}
              </label>
              <textarea
                rows={3}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.descriptionArLabel}
              </label>
              <textarea
                rows={3}
                dir="rtl"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Processing Hours, Max Requests, Sort Order */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.processingHoursLabel}
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={processingTimeHours}
                onChange={(e) => setProcessingTimeHours(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.maxRequestsLabel}
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={maxRequests}
                onChange={(e) => setMaxRequests(e.target.value)}
                placeholder={ga.maxRequestsPlaceholder}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white placeholder:font-sans placeholder:text-xs placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {ga.sortOrderLabel}
              </label>
              <input
                type="number"
                step={1}
                required
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Dynamic Form Fields Builder */}
          <div className="rounded-xl border border-slate-800 bg-[#090C15] p-3.5 sm:p-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-white">
                  {ga.formFieldsSectionTitle}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {ga.formFieldsSectionSubtitle}
                </p>
              </div>
              <button
                type="button"
                disabled={readOnly}
                onClick={handleAddField}
                className="inline-flex min-h-[40px] h-10 sm:h-8 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-600/25 disabled:opacity-45 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ga.addFieldButton}</span>
              </button>
            </div>

            {formFields.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-800 px-3 py-4 text-center text-xs text-slate-500">
                {ga.noFieldsHint}
              </p>
            ) : (
              <div className="space-y-3">
                {formFields.map((field, idx) => (
                  <div
                    key={field._uid}
                    className="rounded-lg border border-slate-800/90 bg-[#101524] p-3 sm:p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                      <span className="font-mono text-[11px] font-semibold text-indigo-300 break-all">
                        #{idx + 1} {field.key ? `· ${field.key}` : ''}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={readOnly || idx === 0}
                          onClick={() => handleMoveField(idx, -1)}
                          aria-label="Move field up"
                          className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly || idx === formFields.length - 1}
                          onClick={() => handleMoveField(idx, 1)}
                          aria-label="Move field down"
                          className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => handleRemoveField(field._uid)}
                          aria-label={ga.removeFieldButton}
                          className="inline-flex h-9 sm:h-7 items-center gap-1 rounded px-2.5 sm:px-2 text-[11px] font-medium text-rose-300 hover:bg-rose-500/15 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{ga.removeFieldButton}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldKeyLabel}
                        </label>
                        <input
                          type="text"
                          required
                          dir="ltr"
                          value={field.key}
                          onChange={(e) =>
                            updateField(field._uid, {
                              key: e.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9_]/g, ''),
                              _manualKey: true,
                            })
                          }
                          placeholder="account_email"
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 font-mono text-base sm:text-xs text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldTypeLabel}
                        </label>
                        <select
                          value={field.type}
                          onChange={(e) =>
                            updateField(field._uid, {
                              type: e.target.value as GiftFormFieldType,
                            })
                          }
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-base sm:text-xs text-white focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="email">{ga.fieldTypeEmail}</option>
                          <option value="text">{ga.fieldTypeText}</option>
                        </select>
                      </div>

                      <div className="flex items-end pb-1">
                        <label className="inline-flex min-h-[36px] items-center gap-2.5 text-xs text-slate-300">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              updateField(field._uid, {
                                required: e.target.checked,
                              })
                            }
                            className="h-4 w-4 shrink-0 rounded border-slate-700 bg-[#090C15]"
                          />
                          <span>{ga.fieldRequiredLabel}</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldLabelEn}
                        </label>
                        <input
                          type="text"
                          required
                          value={field.label_en}
                          onChange={(e) =>
                            updateField(field._uid, {
                              label_en: e.target.value,
                            })
                          }
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-base sm:text-xs text-white focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldLabelAr}
                        </label>
                        <input
                          type="text"
                          required
                          dir="rtl"
                          value={field.label_ar}
                          onChange={(e) =>
                            updateField(field._uid, {
                              label_ar: e.target.value,
                            })
                          }
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-base sm:text-xs text-white focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldPlaceholderEn}
                        </label>
                        <input
                          type="text"
                          value={field.placeholder_en}
                          onChange={(e) =>
                            updateField(field._uid, {
                              placeholder_en: e.target.value,
                            })
                          }
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-base sm:text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-slate-400">
                          {ga.fieldPlaceholderAr}
                        </label>
                        <input
                          type="text"
                          dir="rtl"
                          value={field.placeholder_ar}
                          onChange={(e) =>
                            updateField(field._uid, {
                              placeholder_ar: e.target.value,
                            })
                          }
                          className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-base sm:text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active toggle */}
          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-slate-300">
            <label className="inline-flex min-h-[36px] items-center gap-2.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-slate-700 bg-[#090C15]"
              />
              <span>{ga.isActiveLabel}</span>
            </label>
          </div>

          {/* Footer actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-700 px-4 text-xs font-semibold text-slate-300 hover:text-white"
            >
              {t.admin.products.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || uploading || readOnly}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
            >
              {isEditing ? ga.updateOfferButton : ga.saveOfferButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
