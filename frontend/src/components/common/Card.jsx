export default function Card({ children, className = '', ...props }) {
  return (
    <div 
      className={`bg-white rounded-lg shadow-sm border border-slate-200 p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
