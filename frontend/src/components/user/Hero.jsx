import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, EffectFade, Pagination } from 'swiper/modules'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/effect-fade'

import heroImage1 from '../../assets/header_headphone_image.png'
import heroImage2 from '../../assets/header_playstation_image.png'
import heroImage3 from '../../assets/header_macbook_image.png'

const slides = [
  {
    id: 'sound',
    eyebrow: 'Find your everyday favorite',
    title: 'A little more joy in every day.',
    description: 'Explore thoughtful essentials picked for the way you live.',
    image: heroImage1,
    alt: 'Over-ear headphones',
    background: 'from-gray-50 to-blue-50',
  },
  {
    id: 'play',
    eyebrow: 'Made for your downtime',
    title: 'Make room for a little play.',
    description: 'Discover the latest finds and bring home something special.',
    image: heroImage2,
    alt: 'A home gaming console',
    background: 'from-gray-50 to-indigo-50',
  },
  {
    id: 'create',
    eyebrow: 'New season, new ideas',
    title: 'Find something worth keeping.',
    description: 'Browse the collection and uncover your next daily favorite.',
    image: heroImage3,
    alt: 'A laptop computer',
    background: 'from-gray-50 to-slate-100',
  },
]

const Hero = () => (
  <section className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
    <Swiper
      spaceBetween={0}
      effect="fade"
      loop
      autoplay={{ delay: 5000, disableOnInteraction: false }}
      pagination={{ clickable: true }}
      modules={[Autoplay, Pagination, EffectFade]}
      className="home-hero overflow-hidden rounded-2xl border border-gray-100 shadow-sm sm:rounded-3xl"
    >
      {slides.map((slide) => (
        <SwiperSlide key={slide.id}>
          <div
            className={`flex min-h-[430px] flex-col-reverse items-center justify-between gap-5 bg-gradient-to-br ${slide.background} px-6 py-9 sm:px-10 md:min-h-[450px] md:flex-row md:px-12 lg:px-16`}
          >
            <div className="w-full max-w-xl text-center md:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600 sm:text-sm">
                {slide.eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-gray-900 sm:text-4xl lg:text-[44px]">
                {slide.title}
              </h1>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-gray-600 sm:text-base md:mx-0">
                {slide.description}
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row md:justify-start">
                <Link
                  to="/shop"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
                >
                  Explore the collection <ArrowRight size={17} />
                </Link>
                <Link
                  to="/shop?sort=new"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl px-5 text-sm font-semibold text-gray-700 transition hover:bg-white/70 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
                >
                  See new arrivals
                </Link>
              </div>
            </div>

            <div className="flex w-full flex-1 items-center justify-center">
              <img
                src={slide.image}
                alt={slide.alt}
                className="h-[190px] max-w-full object-contain drop-shadow-lg sm:h-[230px] md:h-[300px] lg:h-[340px]"
              />
            </div>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
    <style>{`
      .home-hero .swiper-pagination-bullet-active {
        width: 20px;
        border-radius: 9999px;
        background: #2563eb;
      }
    `}</style>
  </section>
)

export default Hero
