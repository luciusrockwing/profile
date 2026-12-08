'use client';

import React, { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  OsintTarget,
  SocialHandleSlot,
  SocialPlatform,
  TargetCategory,
  TargetPriority,
  TargetStatus,
  TargetRelationship,
  TimelineEvent,
  RelationshipType,
} from '@/lib/osint-types';
import {
  HANDLE_VERIFICATIONS,
  normalizeStringArray,
  normalizeTagList,
  PLATFORM_REGISTRY,
  PLATFORM_SELECT_OPTIONS,
  RELATIONSHIP_TYPES,
  SAMPLE_AVATAR_LINKS,
  TARGET_CATEGORIES,
  TARGET_PRIORITIES,
  TARGET_STATUSES,
  validateAvatarUrl,
} from '@/lib/osint-engine';
import { AstryxButton } from './astryx/Button';
import { AstryxInput } from './astryx/Input';
import { AstryxSelect } from './astryx/Select';
import { AstryxCard, AstryxCardHeader, AstryxCardBody, AstryxCardFooter } from './astryx/Card';
import { FOCUS_RING } from './astryx/tokens';

interface TargetFormProps {
  initialTarget?: OsintTarget | null;
  existingTargets: OsintTarget[];
  onSave: (target: OsintTarget) => Promise<void>;
  onCancel: () => void;
}

export function TargetForm({
  initialTarget,
  existingTargets,
  onSave,
  onCancel,
}: TargetFormProps) {
  const [alias, setAlias] = useState(initialTarget?.alias || '');
  const [realName, setRealName] = useState(initialTarget?.realName || '');
  const [category, setCategory] = useState<TargetCategory>(initialTarget?.category || 'individual');
  const [status, setStatus] = useState<TargetStatus>(initialTarget?.status || 'active');
  const [priority, setPriority] = useState<TargetPriority>(initialTarget?.priority || 'medium');
  const [avatarUrl, setAvatarUrl] = useState(initialTarget?.avatarUrl || '');
  const [organization, setOrganization] = useState(initialTarget?.organization || '');
  const [location, setLocation] = useState(initialTarget?.location || '');
  const [notes, setNotes] = useState(initialTarget?.notes || '');

  const [tagInput, setTagInput] = useState(initialTarget?.tags?.join(', ') || '');
  const [companyInput, setCompanyInput] = useState(initialTarget?.companies?.join(', ') || '');
  const [groupInput, setGroupInput] = useState(initialTarget?.groups?.join(', ') || '');

  const [handles, setHandles] = useState<SocialHandleSlot[]>(() =>
    initialTarget?.handles || [
      { id: `slot-${Date.now()}-1`, platform: 'twitter', value: '', verified: 'verified' },
      { id: `slot-${Date.now()}-2`, platform: 'telegram', value: '', verified: 'verified' },
    ]
  );

  const [relationships, setRelationships] = useState<TargetRelationship[]>(
    initialTarget?.relationships || []
  );

  const [timeline, setTimeline] = useState<TimelineEvent[]>(
    initialTarget?.timeline || []
  );

  const [avatarStatus, setAvatarStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAvatarChange = (val: string) => {
    setAvatarUrl(val);
    if (!val.trim()) {
      setAvatarStatus('idle');
      setErrorMessage('');
      return;
    }
    const check = validateAvatarUrl(val);
    if (!check.valid) {
      setAvatarStatus('invalid');
      setErrorMessage(check.reason || 'Invalid URL');
    } else {
      setAvatarStatus('valid');
      setErrorMessage('');
    }
  };

  const addHandleSlot = () => {
    setHandles([
      ...handles,
      {
        id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: 'twitter',
        value: '',
        verified: 'verified',
      },
    ]);
  };

  const removeHandleSlot = (id: string) => {
    setHandles(handles.filter((h) => h.id !== id));
  };

  const updateHandleSlot = (id: string, updates: Partial<SocialHandleSlot>) => {
    setHandles(handles.map((h) => (h.id === id ? { ...h, ...updates } : h)));
  };

  const addRelationship = () => {
    const availableTargets = existingTargets.filter((t) => t.id !== initialTarget?.id);
    if (availableTargets.length === 0) return;

    setRelationships([
      ...relationships,
      {
        id: `rel-${Date.now()}`,
        targetId: availableTargets[0].id,
        targetName: availableTargets[0].alias,
        relationshipType: 'collaborator',
      },
    ]);
  };

  const removeRelationship = (id: string) => {
    setRelationships(relationships.filter((r) => r.id !== id));
  };

  const addTimelineEvent = () => {
    const today = new Date().toISOString().slice(0, 10);
    setTimeline([
      ...timeline,
      {
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: today,
        event: '',
        source: '',
      },
    ]);
  };

  const updateTimelineEvent = (id: string, updates: Partial<TimelineEvent>) => {
    setTimeline(timeline.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const removeTimelineEvent = (id: string) => {
    setTimeline(timeline.filter((t) => t.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!alias.trim()) {
      setErrorMessage('Target Alias/Codename is required.');
      return;
    }

    if (avatarUrl) {
      const avatarCheck = validateAvatarUrl(avatarUrl);
      if (!avatarCheck.valid) {
        setErrorMessage(avatarCheck.reason || 'Invalid photo link.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const cleanTags = normalizeTagList(tagInput);
      const cleanCompanies = normalizeStringArray(companyInput.split(','));
      const cleanGroups = normalizeStringArray(groupInput.split(','));
      const validHandles = handles.filter((h) => h.value.trim() !== '');

      const targetPayload: OsintTarget = {
        id: initialTarget?.id || `tgt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        alias: alias.trim(),
        realName: realName.trim() || undefined,
        category,
        status,
        priority,
        avatarUrl: avatarUrl.trim() || undefined,
        organization: organization.trim() || undefined,
        location: location.trim() || undefined,
        companies: cleanCompanies,
        groups: cleanGroups,
        tags: cleanTags,
        handles: validHandles,
        relationships,
        timeline: timeline.filter((tl) => tl.event.trim() !== ''),
        notes: notes.trim(),
        createdAt: initialTarget?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSave(targetPayload);
    } catch (err: unknown) {
      console.error('Save failed:', err instanceof Error ? err.message : 'Unknown error');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full py-7 px-4 sm:px-6">
      <AstryxCard>
        <div className="pt-2.5 flex justify-center" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-white/20" />
        </div>
        <AstryxCardHeader
          title={initialTarget ? 'Edit Target Dossier' : 'New Target Dossier'}
          subtitle={
            initialTarget
              ? `${initialTarget.alias} · Direct-link profile slots with zero binary server storage`
              : 'Direct-link profile slots with zero binary server storage'
          }
        />

        <form onSubmit={handleSubmit}>
          <AstryxCardBody className="space-y-5">
            {errorMessage && (
              <div className="p-3.5 rounded-2xl border border-rose-400/35 bg-rose-500/20 text-rose-100 font-sans text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" strokeWidth={1.5} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Section 1: Zero-Storage Direct Photo Slot */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                    Profile Photo URL
                  </span>
                  <span className="font-sans text-[11px] font-medium text-emerald-300">
                    Direct client asset
                  </span>
                </div>
                <div className="flex items-center space-x-1.5 font-sans text-[11px] text-white/60">
                  <HelpCircle className="w-3.5 h-3.5 text-white/60" strokeWidth={1.5} />
                  <span>Browser fetches directly with no-referrer policy</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="flex-1 w-full">
                  <AstryxInput
                    aria-label="Profile Photo URL"
                    value={avatarUrl}
                    onChange={(e) => handleAvatarChange(e.target.value)}
                    placeholder="https://example.com/photo.jpg (HTTP/HTTPS URL only)"
                    error={avatarStatus === 'invalid' ? 'Invalid URL' : undefined}
                    hint="Server strictly records the URL string. No binary images are uploaded."
                  />
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    <span className="font-sans text-[11px] text-white/60 mr-1">Quick fill:</span>
                    {SAMPLE_AVATAR_LINKS.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAvatarChange(sample.url)}
                        className="font-sans text-[11px] px-2.5 py-1 rounded-full bg-[#0d172b]/80 hover:bg-[#14223d]/90 border border-white/10 text-cyan-200 transition-colors duration-200 cursor-pointer"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-20 h-20 rounded-2xl border border-white/12 bg-[#050a14]/75 flex items-center justify-center overflow-hidden shrink-0">
                  {avatarUrl.trim() && avatarStatus !== 'invalid' ? (
                    <img
                      src={avatarUrl}
                      alt="Avatar slot preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={() => setAvatarStatus('invalid')}
                      onLoad={() => setAvatarStatus('valid')}
                    />
                  ) : (
                    <div className="text-center font-sans text-[11px] text-white/60 p-1">
                      {avatarStatus === 'invalid' ? 'Invalid' : 'Preview'}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Section 2: Identity & Classification */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-4">
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Identity &amp; Classification
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AstryxInput
                  label="Target Alias / Codename *"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="e.g. Phantom, Cipher, BlueHawk"
                  required
                />
                <AstryxInput
                  label="Real Name (If Confirmed)"
                  value={realName}
                  onChange={(e) => setRealName(e.target.value)}
                  placeholder="e.g. John Doe, Sarah Connor"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <AstryxSelect
                  label="Target Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TargetCategory)}
                  options={TARGET_CATEGORIES}
                />

                <AstryxSelect
                  label="Surveillance Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TargetStatus)}
                  options={TARGET_STATUSES}
                />

                <AstryxSelect
                  label="Priority Level"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TargetPriority)}
                  options={TARGET_PRIORITIES}
                />
              </div>
            </section>

            {/* Section 3: Affiliations & Geography */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-4">
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Affiliations &amp; Geography
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AstryxInput
                  label="Primary Organization"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. CyberSec Dynamics, Apex Holding"
                />
                <AstryxInput
                  label="Known Location / Geo"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Geneva, Switzerland; Tallinn, Estonia"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AstryxInput
                  label="Associated Companies (comma-separated)"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="Apex Corp, Nexus Ltd, Vault Tech"
                  hint="Used to construct link graph nodes and organizational bridges"
                />
                <AstryxInput
                  label="Affiliated Groups / Syndicates (comma-separated)"
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value)}
                  placeholder="RedCell, DarkNet Syndicate, FinSec Group"
                  hint="Groups link multiple targets into shared clusters on graph view"
                />
              </div>
            </section>

            {/* Section 4: Social Media & Online Identity Handle Slots */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                    Handle &amp; Platform Slots{' '}
                    <span className="font-mono text-white/75 tabular-nums">
                      ({handles.length})
                    </span>
                  </h3>
                  <p className="font-sans text-xs text-white/70 mt-1">
                    Add usernames, email addresses, crypto wallets, or website handles.
                  </p>
                </div>
                <AstryxButton
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  onClick={addHandleSlot}
                >
                  Add Slot
                </AstryxButton>
              </div>

              <div className="space-y-2">
                {handles.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-2xl border border-white/[0.08] bg-[#050a14]/65"
                  >
                    <div className="w-full sm:w-40">
                      <AstryxSelect
                        aria-label="Slot platform"
                        value={slot.platform}
                        onChange={(e) =>
                          updateHandleSlot(slot.id, {
                            platform: e.target.value as SocialPlatform,
                          })
                        }
                        options={PLATFORM_SELECT_OPTIONS}
                      />
                    </div>

                    {slot.platform === 'custom' && (
                      <div className="w-full sm:w-32">
                        <AstryxInput
                          aria-label="Custom platform label"
                          value={slot.customLabel || ''}
                          onChange={(e) =>
                            updateHandleSlot(slot.id, { customLabel: e.target.value })
                          }
                          placeholder="Label (e.g. Keybase)"
                        />
                      </div>
                    )}

                    <div className="flex-1">
                      <AstryxInput
                        aria-label="Handle or identifier"
                        value={slot.value}
                        onChange={(e) =>
                          updateHandleSlot(slot.id, { value: e.target.value })
                        }
                        placeholder={
                          PLATFORM_REGISTRY[slot.platform]?.placeholder ||
                          'Handle / Username / Identifier'
                        }
                      />
                    </div>

                    <div className="w-full sm:w-32">
                      <AstryxSelect
                        aria-label="Handle verification status"
                        value={slot.verified}
                        onChange={(e) =>
                          updateHandleSlot(slot.id, {
                            verified: e.target.value as 'verified' | 'suspected' | 'impersonator',
                          })
                        }
                        options={HANDLE_VERIFICATIONS}
                      />
                    </div>

                    <AstryxButton
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="w-4 h-4 text-white/65 hover:text-rose-300" strokeWidth={1.5} />}
                      onClick={() => removeHandleSlot(slot.id)}
                      aria-label="Remove Slot"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Section 5: Cross-Target Relationships */}
            {existingTargets.length > 0 && (
              <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                      Entity Relationships{' '}
                      <span className="font-mono text-white/75 tabular-nums">
                        ({relationships.length})
                      </span>
                    </h3>
                    <p className="font-sans text-xs text-white/70 mt-1">
                      Link this dossier directly to other recorded targets on the graph.
                    </p>
                  </div>
                  <AstryxButton
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    onClick={addRelationship}
                  >
                    Link Entity
                  </AstryxButton>
                </div>

                <div className="space-y-2">
                  {relationships.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-2xl border border-white/[0.08] bg-[#050a14]/65"
                    >
                      <div className="flex-1">
                        <AstryxSelect
                          aria-label="Linked target"
                          value={rel.targetId}
                          onChange={(e) => {
                            const found = existingTargets.find((t) => t.id === e.target.value);
                            setRelationships(
                              relationships.map((r) =>
                                r.id === rel.id
                                  ? {
                                      ...r,
                                      targetId: e.target.value,
                                      targetName: found?.alias || 'Unknown',
                                    }
                                  : r
                              )
                            );
                          }}
                          options={existingTargets
                            .filter((t) => t.id !== initialTarget?.id)
                            .map((t) => ({
                              value: t.id,
                              label: `${t.alias} (${t.category})`,
                            }))}
                        />
                      </div>

                      <div className="w-full sm:w-52">
                        <AstryxSelect
                          aria-label="Relationship type"
                          value={rel.relationshipType}
                          onChange={(e) => {
                            setRelationships(
                              relationships.map((r) =>
                                r.id === rel.id
                                  ? {
                                      ...r,
                                      relationshipType: e.target.value as RelationshipType,
                                    }
                                  : r
                              )
                            );
                          }}
                          options={RELATIONSHIP_TYPES}
                        />
                      </div>

                      <AstryxButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="w-4 h-4 text-white/65 hover:text-rose-300" strokeWidth={1.5} />}
                        onClick={() => removeRelationship(rel.id)}
                        aria-label="Remove Relationship"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 6: Chronology & Timeline */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                    Chronology &amp; Timeline{' '}
                    <span className="font-mono text-white/75 tabular-nums">
                      ({timeline.length})
                    </span>
                  </h3>
                  <p className="font-sans text-xs text-white/70 mt-1">
                    Log timestamped intelligence sightings, domain registrations, or incidents.
                  </p>
                </div>
                <AstryxButton
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  onClick={addTimelineEvent}
                >
                  Add Event
                </AstryxButton>
              </div>

              {timeline.length > 0 && (
                <div className="space-y-2">
                  {timeline.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-2xl border border-white/[0.08] bg-[#050a14]/65"
                    >
                      <div className="w-full sm:w-36">
                        <AstryxInput
                          aria-label="Event date"
                          type="date"
                          value={item.date}
                          onChange={(e) =>
                            updateTimelineEvent(item.id, { date: e.target.value })
                          }
                        />
                      </div>
                      <div className="flex-1">
                        <AstryxInput
                          aria-label="Event description"
                          value={item.event}
                          onChange={(e) =>
                            updateTimelineEvent(item.id, { event: e.target.value })
                          }
                          placeholder="Observed activity or intelligence event..."
                        />
                      </div>
                      <div className="w-full sm:w-40">
                        <AstryxInput
                          aria-label="Event source"
                          value={item.source || ''}
                          onChange={(e) =>
                            updateTimelineEvent(item.id, { source: e.target.value })
                          }
                          placeholder="Source (optional)"
                        />
                      </div>
                      <AstryxButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 className="w-4 h-4 text-white/65 hover:text-rose-300" strokeWidth={1.5} />}
                        onClick={() => removeTimelineEvent(item.id)}
                        aria-label="Remove Timeline Event"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Section 7: Tags & Forensic Notes */}
            <section className="rounded-2xl bg-[#070e1c]/65 border border-white/[0.08] p-4 sm:p-5 space-y-4">
              <h3 className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Tags &amp; Forensic Notes
              </h3>

              <AstryxInput
                label="Tags & Classifiers (comma-separated)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="apt29, financial_fraud, vip, ransomware, crypto_launderer"
                hint="Use tags to categorize investigation targets across multiple vectors"
              />

              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium text-white/80">
                  Forensic Notes &amp; Intelligence Summary
                </label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record investigative findings, operational history, observed aliases, or verified associations..."
                  className={`w-full px-3.5 py-2.5 rounded-2xl font-sans text-sm bg-[#060c18]/65 hover:bg-[#0a1324]/75 focus:bg-[#0d182d]/85 border border-white/10 text-white placeholder:text-white/45 hover:border-white/20 focus:border-cyan-400 transition-colors ${FOCUS_RING}`}
                />
              </div>
            </section>
          </AstryxCardBody>

          <AstryxCardFooter className="flex items-center justify-between">
            <AstryxButton
              type="button"
              variant="outline"
              onClick={onCancel}
            >
              Cancel
            </AstryxButton>

            <AstryxButton
              type="submit"
              variant="primary"
              loading={isSubmitting}
              icon={<Save className="w-4 h-4" strokeWidth={1.75} />}
            >
              Save Target Dossier
            </AstryxButton>
          </AstryxCardFooter>
        </form>
      </AstryxCard>
    </div>
  );
}
