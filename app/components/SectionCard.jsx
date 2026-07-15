import { useNavigate } from "react-router";
import { Badge, Text, InlineStack, Box } from "@shopify/polaris";
import { getOptimizedImageUrl } from "../utils/media";

export function SectionCard({ section }) {
  const navigate = useNavigate();

  return (
    <div className="sc-card">
      <div className="sc-card__inner">
        {/* Image area */}
        <div className="sc-card__image-area">
          {section.thumbnail || section.previewImage ? (
            <img
              src={getOptimizedImageUrl(section.thumbnail || section.previewImage, 600)}
              alt={section.name}
              className="sc-card__image"
              loading="lazy"
            />
          ) : (
            <div className="sc-card__placeholder">
              <div className="sc-card__placeholder-icon">
                {section.category?.icon ? section.category.icon.substring(0,2) : '🧩'}
              </div>
              <span>Preview</span>
            </div>
          )}
          
          <div className="sc-card__badges">
            {section.isNew && (
              <Badge tone="warning">New</Badge>
            )}
            {section.isPremium ? (
              <Badge tone="magic">${section.price}</Badge>
            ) : (
              <Badge tone="success">Free</Badge>
            )}
          </div>
          
          {/* Hover overlay */}
          <div className="sc-card__overlay">
            <div className="sc-card__overlay-actions">
              <button className="sc-btn sc-btn--primary" onClick={() => navigate(`/app/section/${section.slug}`)}>
                Live Preview
              </button>
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="sc-card__content">
          <Text as="h3" variant="headingMd">
            {section.name}
          </Text>
          <Box paddingBlockStart="100">
            <Text as="p" variant="bodySm" tone="subdued">
              {section.description || "No description provided."}
            </Text>
          </Box>
          <div className="sc-card__footer">
            <button 
              className="sc-card__link"
              onClick={() => navigate(`/app/section/${section.slug}`)}
            >
              View Details →
            </button>
            <InlineStack gap="200">
              <Badge>v{section.version || "1.0"}</Badge>
            </InlineStack>
          </div>
        </div>
      </div>

      <style>{`
        .sc-card {
          height: 100%;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e3e5e7;
          background: #fff;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .sc-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px -8px rgba(0,0,0,0.1);
        }
        .sc-card__inner {
          height: 100%;
          display: flex;
          flex-direction: column;
        }

        .sc-card__image-area {
          position: relative;
          width: 100%;
          aspect-ratio: 16/9;
          background: #f6f6f7;
          overflow: hidden;
        }
        .sc-card__image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .sc-card__placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: linear-gradient(145deg, #f1f2f4 0%, #e4e5e7 100%);
          color: #8c9196;
          font-size: 13px;
        }
        .sc-card__placeholder-icon {
          font-size: 32px;
        }

        .sc-card__badges {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 2;
          display: flex;
          gap: 6px;
        }

        .sc-card__overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: opacity 0.25s ease;
          z-index: 3;
        }
        .sc-card:hover .sc-card__overlay {
          opacity: 1;
        }
        .sc-card__overlay-actions {
          display: flex;
          gap: 10px;
        }
        .sc-btn {
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 500;
          font-size: 13px;
          cursor: pointer;
          border: none;
          font-family: inherit;
        }
        .sc-btn--primary {
          background: #fff;
          color: #202223;
        }
        .sc-btn--primary:hover {
          background: #f6f6f7;
        }

        .sc-card__content {
          padding: 16px;
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .sc-card__footer {
          margin-top: auto;
          padding-top: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .sc-card__link {
          background: none;
          border: none;
          padding: 0;
          color: #2c6ecb;
          font-weight: 500;
          font-size: 13px;
          cursor: pointer;
          text-decoration: none;
        }
        .sc-card__link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
}
