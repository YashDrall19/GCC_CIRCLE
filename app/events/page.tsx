'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Users, Coffee, Wind, CheckCircle2, Clock3, Lightbulb } from 'lucide-react';
import Script from 'next/script';
import Image from 'next/image';
import PageMotion from '@/components/PageMotion';

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/admin/events');
        const data = await response.json();
        if (data.success) {
          setEvents(data.data || []);
        }
      } catch (error) {
        console.error('Failed to fetch events', error);
      }
    };

    fetchEvents();
  }, []);

  const parseEventDate = (event: any) => {
    if (!event) return null;

    if (event.date && /^\d{4}-\d{2}-\d{2}$/.test(event.date)) {
      return new Date(event.date);
    }

    if (event.year && event.month && event.date) {
      const numericDay = Number(String(event.date).replace(/\D/g, ''));
      const monthIndex = new Date(`${event.month} 1, ${event.year}`).getMonth();
      return new Date(Number(event.year), monthIndex, numericDay);
    }

    return null;
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isUpcomingEvent = (event: any) => {
    const parsedDate = parseEventDate(event);
    if (parsedDate) {
      return parsedDate >= today;
    }

    return Boolean(event?.registrations_open);
  };

  const upcomingData = events.filter(isUpcomingEvent);
  const pastData = events.filter((event) => !isUpcomingEvent(event));

  const getEventImage = (event: any) => event?.cover_image || event?.img || event?.images?.[0] || '';
  const getEventTitle = (event: any) => event?.name || event?.type || event?.city || 'Event';
  const getEventLocation = (event: any) => event?.city || '';
  const getEventDateLabel = (event: any) => {
    if (event?.date && /^\d{4}-\d{2}-\d{2}$/.test(event.date)) {
      return new Date(event.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }

    if (event?.date && event?.month && event?.year) {
      return `${event.date} ${event.month} ${event.year}`;
    }

    return '';
  };

  const experienceFeatures = [
    {
      icon: <Users size={24} />,
      title: 'Executive-Level Networking',
      desc: "Meet senior leaders, GCC heads, functional leaders, and enterprise decision makers from India's leading Global Capability Centres.",
    },
    {
      icon: <Coffee size={24} />,
      title: 'Curated Conversations',
      desc: 'Participate in discussions that focus on strategy, leadership, innovation, talent, AI, workplace transformation, and the evolving role of GCCs.',
    },
    {
      icon: <Wind size={24} />,
      title: 'Meaningful Connections',
      desc: 'Our events are intentionally small, allowing every attendee to contribute, engage, and build relationships that continue long after the event.',
    },
    {
      icon: <Lightbulb size={24} />,
      title: 'Executive Intelligence',
      desc: "Walk away with perspectives, ideas, and peer insights you won't find in public conferences or webinars.",
    },
  ];

  return (
    <PageMotion className="bg-[#070b14] text-white pt-16 sm:pt-20">
      {/* Hero */}
      <section className="relative py-16 sm:py-24 lg:py-28 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] sm:w-[700px] h-[400px] sm:h-[700px] rounded-full bg-[#D2A679]/8 blur-[100px]" />
        </div>
        <div className="relative max-w-4xl mx-auto text-center">
          <span className="text-[#D2A679] text-xs font-semibold uppercase tracking-widest mb-4 sm:mb-5 block">GCC Circle Events</span>
          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 sm:mb-6">
            Where India's GCC <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-[#1a6cff] to-[#38bdf8] bg-clip-text text-transparent">
              Leaders Meet
            </span>
          </h1>
          <p className="text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed px-2">
            The GCC Circle hosts invitation-only experiences designed <br className='sm:hidden' /> {" "}for the leaders shaping the future of Global Capability Centres.
          </p>
          <p className="text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed px-2">
            From closed-door executive roundtables and private leadership mixers to fireside conversations and strategic networking experiences, every gathering is intentionally curated to encourage honest conversations, meaningful relationships, and practical insights.
          </p>
        </div>
      </section>

      {/* The Experience */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 border-t border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-[#D2A679] text-xs font-semibold uppercase tracking-widest mb-4 block">The Experience</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">Why Attend</h2>
            <p className="text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed px-2">
              Every GCC Circle experience is designed around one objective: creating conversations that move the industry forward.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-8">
            {experienceFeatures.map((f) => (
              <div
                key={f.title}
                className="group p-6 sm:p-8 rounded-2xl border border-white/10 bg-white/[0.03] hover:border-[#D2A679]/40 hover:bg-white/[0.05] transition-all duration-300"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#D2A679]/15 flex items-center justify-center text-[#D2A679] mb-4 sm:mb-5 group-hover:bg-[#D2A679]/25 transition-colors duration-300">
                  {f.icon}
                </div>
                <h3 className="font-bold text-base sm:text-lg mb-2">{f.title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      <section id="upcoming" className="py-16 sm:py-24 px-4 sm:px-6 bg-white/[0.02] border-y border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 sm:mb-14 gap-4">
            <div>
              <span className="text-[#D2A679] text-xs font-semibold uppercase tracking-widest mb-3 block">What&apos;s Coming</span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold">Upcoming Events</h2>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-5 sm:gap-8">
            {upcomingData.length === 0 ? (
              <div className="col-span-full flex min-h-[180px] items-center justify-center text-center text-white/50 text-lg sm:text-xl">
                No Events to show
              </div>
            ) : (
              upcomingData.map((e, i) => (
                <Link key={e?.slug || `${e?.id || i}` } href={`events/${e?.slug || e?.id}`}>
                  <div
                    key={i}
                    className="group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-white/[0.03] hover:border-[#D2A679]/50 transition-all duration-300"
                  >
                    <div className="absolute inset-0">
                      {e?.cover_image || e?.img ? (
                        <img src={getEventImage(e)} alt={getEventTitle(e)} className="w-full h-full object-cover" />
                      ) : null}
                      <div className="absolute inset-0 bg-black/40 sm:bg-black/30" />
                      <div className="absolute inset-0 bg-gradient-to-br from-[#070b14]/40 via-[#070b14]/70 to-[#070b14]/95 sm:from-[#070b14]/30 sm:via-[#070b14]/60 sm:to-[#070b14]/90" />
                    </div>
                    <div className="absolute top-0 right-0 w-40 sm:w-56 h-40 sm:h-56 bg-[#D2A679]/5 rounded-full -translate-y-1/2 translate-x-1/3 group-hover:bg-[#D2A679]/10 transition-colors duration-300 pointer-events-none" />
                    <div className="relative p-6 sm:p-10">
                      <div className="flex flex-col sm:flex-row items-start sm:items-start justify-between mb-4 sm:mb-6 gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-[#D2A679] text-xs font-semibold uppercase tracking-widest mb-2">
                            <Calendar size={12} />
                            {getEventDateLabel(e)}
                          </div>
                          <h3 className="text-2xl sm:text-3xl font-bold mb-1">{getEventTitle(e)}</h3>
                          <p className="text-white/50 text-sm font-medium">{getEventLocation(e)}</p>
                        </div>
                        <div
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap ${
                          e?.registrations_open
                            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                            : "bg-amber-500/15 border-amber-500/30 text-amber-400"
                        }`}
                      >
                        {e?.registrations_open ? (
                          <CheckCircle2 size={10} />
                        ) : (
                          <Clock3 size={10} />
                        )}

                        {e?.registrations_open
                          ? "Registrations Open"
                          : "Registrations Closed"}
                      </div>
                      </div>
                      <br /><br />
                      <p className="text-white/55 text-sm leading-relaxed mb-6 sm:mb-8">{e?.desc || e?.description?.replace(/<[^>]+>/g, ' ').slice(0, 160) || ''}...</p>
                      {e?.registrations_open && e?.registration_link && (
                        <a
                          href={e.registration_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="luma-checkout--button inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 bg-[#D2A679] hover:bg-[#B87333] text-white text-sm font-semibold rounded-full transition-all duration-200 hover:shadow-[0_0_20px_rgba(26,108,255,0.4)]"
                          data-luma-action="checkout"
                          data-luma-event-id={e.registration_link.split("/").pop()}
                          onClick={e => e.stopPropagation()}
                        >
                          Register Now <ArrowRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Past Events */}
      <section id="past" className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <span className="text-[#D2A679] text-xs font-semibold uppercase tracking-widest mb-4 block">We&apos;ve Been Busy</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold">Past Events</h2>
            <p className="text-white/50 mt-3 sm:mt-4 text-base sm:text-lg max-w-xl mx-auto px-2">
              Inside the Leadership Experiences Shaping India's GCC Ecosystem.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
            {pastData.length === 0 ? (
              <div className="col-span-full flex min-h-[180px] items-center justify-center text-center text-white/50 text-lg sm:text-xl">
                No Events to show
              </div>
            ) : (
              pastData.map((e, i) => (
                <Link key={e?.slug || `${e?.id || i}`} href={`events/${e?.slug || e?.id}`}>
                  <div
                    className="group overflow-hidden rounded-2xl border border-white/10 hover:border-[#B87333] hover:bg-[#D2A679] transition-all duration-300"
                  >
                  <div className="relative overflow-hidden aspect-video">
                    <Image
                      src={getEventImage(e) || '/images/notfound.png'}
                      alt={`${getEventLocation(e)} event`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-transparent" />
                    <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4">
                      <div className="text-white font-bold text-lg sm:text-xl">{getEventLocation(e)}</div>
                      <div className="text-[#D2A679] text-xs font-semibold uppercase tracking-wide">{getEventDateLabel(e)}</div>
                    </div>
                  </div>
                  <div className="p-4 sm:p-6 bg-white/[0.03]">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white font-semibold text-sm sm:text-base">{getEventTitle(e)}</div>
                        <div className="text-white/40 text-xs sm:text-sm mt-1">{e?.attendees ? `${e.attendees} attendees` : 'Open event'}</div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                        <ArrowRight size={14} className="text-white/50" />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="relative rounded-2xl sm:rounded-3xl border border-[#1a6cff]/30 bg-gradient-to-br from-[#1a6cff]/10 to-transparent p-8 sm:p-14">
            <div className="absolute inset-0 pointer-events-none rounded-2xl sm:rounded-3xl overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 sm:w-72 h-48 sm:h-72 bg-[#D2A679]/15 rounded-full blur-[60px]" />
            </div>
            <div className="relative">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4">Want to be in the room?</h2>
              <p className="text-white/55 mb-6 sm:mb-8 leading-relaxed text-sm sm:text-base px-2">
                Join the GCC Circle and get exclusive access to all upcoming events, roundtables, and leadership summits.
              </p>
              <Link
                href="/join"
                className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 bg-[#D2A679] hover:bg-[#B87333] text-white font-semibold rounded-full transition-all duration-200 hover:shadow-[0_0_30px_rgba(26,108,255,0.45)] text-sm sm:text-base"
              >
                Join the Circle <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Script
        id="luma-checkout"
        src="https://embed.lu.ma/checkout-button.js"
        strategy="lazyOnload"
      />
    </PageMotion>
  );
}
