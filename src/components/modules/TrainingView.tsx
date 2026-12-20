import React, { useState } from 'react';
import { GraduationCap, CheckCircle2 } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { PageHeader, Surface, secondaryBtnCls } from '../ui/Primitives';

export function TrainingView() {
  const { state, notify } = useGarage();
  const [trackFilter, setTrackFilter] = useState<string>('All');
  const tracks = ['All', 'Diagnostics', 'EV & Hybrid', 'Mechanical', 'Safety'];
  const visible = trackFilter === 'All' ? state.trainingCourses : state.trainingCourses.filter((c) => c.track === trackFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mechanic Training Academy"
        subtitle="Technical courses, diagnostic practice, safety compliance, and certifications through authorized training providers."
      />

      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit overflow-x-auto">
        {tracks.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTrackFilter(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              trackFilter === t
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visible.map((course) => (
          <Surface key={course.id} className="p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {course.track} · {course.level} · {course.durationHours} hrs
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 mt-1">{course.title}</h3>
              </div>
              <GraduationCap className="w-5 h-5 text-slate-400 shrink-0" />
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400">
              Provider: <span className="font-medium text-slate-800 dark:text-slate-200">{course.provider}</span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
                <span>{course.enrolledCount} mechanics enrolled</span>
                <span>{course.completionPct}% cohort completion</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-blue-600 dark:bg-blue-500" style={{ width: `${course.completionPct}%` }} />
              </div>
            </div>

            <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              {course.certificateEligible && (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Exam & Certificate Track</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => notify(`Opened syllabus for "${course.title}".`, 'info')}
                className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}
              >
                Open Module
              </button>
            </div>
          </Surface>
        ))}
      </div>
    </div>
  );
}
