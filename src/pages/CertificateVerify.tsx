import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useLanguage } from '../hooks/useLanguage'
import { verifyCertificate, formatCertificateDate, CertificateData } from '../utils/certificate'

export function CertificateVerify() {
  const { certId } = useParams<{ certId: string }>()
  const { language, t } = useLanguage()
  const [certificate, setCertificate] = useState<CertificateData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!certId) {
      setIsLoading(false)
      return
    }
    verifyCertificate(certId).then(result => {
      setCertificate(result)
      setIsLoading(false)
    })
  }, [certId])

  if (isLoading) {
    return (
      <div>
        <section className="bg-slate-900 pt-32 pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-white mb-6">
              {t('cert.verified.title')}
            </h1>
            <p className="text-lg text-white/70">{t('common.loading')}</p>
          </div>
        </section>
      </div>
    )
  }

  if (!certificate) {
    return (
      <div>
        <section className="bg-slate-900 pt-32 pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-full text-sm font-semibold mb-8">
              {t('cert.invalid.badge')}
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-6 max-w-3xl">
              {t('cert.invalid.title')}
            </h1>
            <p className="text-lg md:text-xl text-white/70 max-w-2xl leading-relaxed">
              {t('cert.invalid.subtitle')}
            </p>
          </div>
        </section>

        <section className="py-20 bg-stone-50">
          <div className="max-w-md mx-auto px-4 text-center">
            <div className="bg-white rounded-2xl p-8 shadow-sm">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h2 className="text-2xl font-serif text-slate-900 mb-4">{t('cert.invalid.notFound')}</h2>
              <p className="text-slate-500 mb-8">{t('cert.invalid.text')}</p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-action text-white px-6 py-3 rounded-lg font-semibold hover:bg-action-hover transition-colors"
              >
                <svg className="w-5 h-5 rtl:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {t('cert.invalid.back')}
              </Link>
            </div>
          </div>
        </section>
      </div>
    )
  }

  const holderName = language === 'he' ? certificate.holderNameHe : certificate.holderName
  const formattedDate = formatCertificateDate(certificate.issueDate, language)
  const cohortDisplay = `${certificate.cohortStart}`

  return (
    <div>
      <section className="bg-slate-900 pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-full text-sm font-semibold mb-8">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {t('cert.verified.badge')}
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-6 max-w-3xl">
            {t('cert.verified.title')}
          </h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl leading-relaxed">
            {t('cert.verified.subtitle')}
          </p>
        </div>
      </section>

      <section className="py-20 bg-stone-50">
        <div className="max-w-xl mx-auto px-4">
          <div className="bg-white rounded-2xl overflow-hidden shadow-lg">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-8 text-center">
              <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <h2 className="text-2xl font-serif text-white mb-2">{t('cert.program')}</h2>
              <p className="text-white/60 text-sm">{t('cert.completion')}</p>
            </div>

            <div className="p-8">
              <div className="space-y-6">
                <div className="flex justify-between items-center py-4 border-b border-gray-100">
                  <span className="text-slate-500">{t('cert.holder')}</span>
                  <span className="font-semibold text-slate-900 text-lg">{holderName}</span>
                </div>
                <div className="flex justify-between items-center py-4 border-b border-gray-100">
                  <span className="text-slate-500">{t('cert.cohort')}</span>
                  <span className="font-semibold text-slate-900">{cohortDisplay}</span>
                </div>
                <div className="flex justify-between items-center py-4 border-b border-gray-100">
                  <span className="text-slate-500">{t('cert.issued')}</span>
                  <span className="font-semibold text-slate-900">{formattedDate}</span>
                </div>
                <div className="flex justify-between items-center py-4">
                  <span className="text-slate-500">{t('cert.id')}</span>
                  <span className="font-mono text-sm text-slate-700 bg-slate-100 px-3 py-1 rounded">
                    {certificate.certId}
                  </span>
                </div>
              </div>

              <div className="mt-8 p-4 bg-emerald-50 rounded-xl flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <div className="font-semibold text-emerald-800">{t('cert.authentic')}</div>
                  <p className="text-sm text-emerald-600">{t('cert.authentic.text')}</p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <img src="/images/lapidim-logo.jpeg" alt="Lapidim Logo" className="w-8 h-8 rounded-lg object-cover" />
                  <span className="font-semibold text-slate-900">{t('cert.network')}</span>
                </div>
                <p className="text-xs text-slate-500">{t('cert.technion')}</p>
                {/* This page is what an outside verifier sees, so the issuing
                    faculty is named with its own mark rather than text alone.
                    Sized by width so it shrinks inside the card on a phone. */}
                <img
                  src={language === 'he' ? '/images/technion-taub-cs-he.png' : '/images/technion-taub-cs-en.png'}
                  alt={t('cert.technion')}
                  className="w-full max-w-[320px] h-auto mx-auto mt-5 dark:hidden"
                />
                <img
                  src={language === 'he' ? '/images/taub-cs-white-he.png' : '/images/taub-cs-white-en.png'}
                  alt={t('cert.technion')}
                  className="w-full max-w-[320px] h-auto mx-auto mt-5 hidden dark:block"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
