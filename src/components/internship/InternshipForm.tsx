import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, CheckCircle2, GraduationCap, Briefcase, Loader2 } from 'lucide-react';
import { db, isFirebaseConfigured } from '../../lib/firebase';
import { COURSES } from '../../data/internship';
import { PageRoute } from '../../types';

export interface InternshipFormProps {
  type: 'student' | 'professional';
  onNavigate: (route: PageRoute) => void;
}

export const InternshipForm: React.FC<InternshipFormProps> = ({ type, onNavigate }) => {
  const isStudent = type === 'student';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [course, setCourse] = useState(COURSES[0] || 'Full Stack Web Development');
  const [durationMonths, setDurationMonths] = useState<number>(3);
  const [durationDays, setDurationDays] = useState<number>(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [college, setCollege] = useState('');
  const [degree, setDegree] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [qualification, setQualification] = useState('');
  const [currentlyWorking, setCurrentlyWorking] = useState(false);
  const [company, setCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg('Please complete all required personal contact fields.');
      return;
    }

    if (isStudent && !college.trim()) {
      setErrorMsg('Please enter your college or university name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const prefix = isStudent ? 'IAMT-APP-STU' : 'IAMT-APP-PRO';
      const applicationId = `${prefix}-${Date.now().toString().slice(-6)}`;

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'internshipApplications'), {
          applicationId,
          type,
          status: 'pending',
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: '',
          area: '',
          city: city.trim(),
          state: stateVal.trim(),
          pincode: '',
          course,
          durationMonths: durationDays > 0 ? 0 : durationMonths,
          durationDays,
          startDate,
          endDate,
          college: college.trim(),
          degree: degree.trim(),
          department: department.trim(),
          semester: semester.trim(),
          qualification: qualification.trim(),
          currentlyWorking,
          company: company.trim(),
          designation: designation.trim(),
          createdAt: serverTimestamp(),
          adminNote: '',
          reviewedAt: null,
          reviewedBy: '',
          certificateId: '',
        });
      }

      setSubmittedId(applicationId);
    } catch (err) {
      console.error('[InternshipForm] Submission error:', err);
      setErrorMsg('Unable to submit your application right now. Please try again shortly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 bg-[#F5F8FC] min-h-[75vh]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('/training')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:text-[#1C35EA] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Training &amp; Internships</span>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1C35EA] flex items-center justify-center">
              {isStudent ? <GraduationCap className="w-5 h-5" /> : <Briefcase className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14205A] tracking-tight">
                {isStudent ? 'Student Internship Application' : 'Professional Internship Application'}
              </h1>
              <p className="text-sm text-slate-500">
                {isStudent
                  ? 'Hands-on software, AI, and cloud project experience for college students.'
                  : 'Industry-focused engineering mentorship for graduates and working professionals.'}
              </p>
            </div>
          </div>

          {submittedId ? (
            <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900">Application Received</h2>
              <p className="text-sm text-slate-600">
                Your reference ID is <span className="font-mono font-bold text-slate-900">{submittedId}</span>.
                Our training team will review your details and contact you soon.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/training')}
                className="mt-2 px-5 py-2.5 rounded-lg bg-[#1C35EA] text-white text-sm font-semibold hover:bg-[#152AC0] cursor-pointer"
              >
                Explore Programs
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {errorMsg && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred Track / Course
                  </label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1C35EA] focus:outline-none"
                  >
                    {COURSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Duration
                  </label>
                  <select
                    value={durationDays > 0 ? `days:${durationDays}` : `months:${durationMonths}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.startsWith('days:')) {
                        setDurationDays(Number(val.slice(5)) || 10);
                        setDurationMonths(0);
                      } else {
                        setDurationDays(0);
                        setDurationMonths(Number(val.slice(7)) || 3);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-[#1C35EA] focus:outline-none"
                  >
                    <option value="days:10">10 Days</option>
                    {[1, 2, 3, 6].map((m) => (
                      <option key={m} value={`months:${m}`}>
                        {m} {m === 1 ? 'Month' : 'Months'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Pondicherry / Chennai"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    placeholder="Tamil Nadu / Puducherry"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                  />
                </div>
              </div>

              {isStudent ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      College / University Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="Enter your college or university"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="B.Tech / B.Sc / MCA"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Department &amp; Semester
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="CSE / IT"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        placeholder="Sem / Year"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Highest Qualification
                    </label>
                    <input
                      type="text"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="B.E / MCA / M.Sc"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={currentlyWorking}
                        onChange={(e) => setCurrentlyWorking(e.target.checked)}
                        className="rounded border-slate-300 text-[#1C35EA]"
                      />
                      <span>Currently working</span>
                    </label>
                  </div>
                  {currentlyWorking && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Organization / Company
                        </label>
                        <input
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Company name"
                          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Designation
                        </label>
                        <input
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="Current role"
                          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1C35EA] focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-lg bg-[#1C35EA] hover:bg-[#152AC0] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting…</span>
                    </>
                  ) : (
                    <span>Submit Application</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default InternshipForm;
