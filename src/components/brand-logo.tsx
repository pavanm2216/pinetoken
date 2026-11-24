type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className = "" }: BrandLogoProps) {
  return (
    <img
      src="/images/pinextoken-labs-final.png"
      alt="PineXtoken Labs"
      className={`block max-w-full object-contain ${className}`}
    />
  );
}
