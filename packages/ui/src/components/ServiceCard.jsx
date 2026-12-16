import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Card } from './Card.jsx';
import { Button } from './Button.jsx';

export function ServiceCard({
  service,
  title,
  shortDescription,
  features = [],
  learnMoreLabel = 'View Details',
  quoteLabel = 'Request a Quote',
  onQuoteClick,
}) {
  return (
    <Card hover className="overflow-hidden flex flex-col h-full group">
      <div className="relative h-48 bg-[#071C42] overflow-hidden">
        <img
          src={service.image}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute top-3 left-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#071C42]/85 text-[#F5C928] border border-[#F5C928]/30 backdrop-blur-xs">
          {service.category}
        </span>
      </div>

      <div className="p-6 flex flex-col flex-1">
        <h3 className="text-lg font-bold text-[#071C42] mb-2">{title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">{shortDescription}</p>

        {features.length > 0 && (
          <ul className="space-y-1.5 mb-5 flex-1">
            {features.slice(0, 3).map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-[#19A7A0] shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 mt-auto">
          <Link
            to={`/services/${service.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D78] hover:text-[#071C42]"
          >
            {learnMoreLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
          {onQuoteClick ? (
            <Button
              variant="accent"
              size="sm"
              className="ml-auto"
              onClick={() => onQuoteClick(service)}
            >
              {quoteLabel}
            </Button>
          ) : (
            <Link to={`/contact?service=${service.slug}&category=quotation`} className="ml-auto">
              <Button variant="accent" size="sm">
                {quoteLabel}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
