import React from 'react';
import './Button.css';

interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  onClick, 
  variant = 'primary',
  icon 
}) => {
  return (
    <button 
      className={`custom-button custom-button--${variant}`}
      onClick={onClick}
    >
      {icon && <span className="custom-button__icon">{icon}</span>}
      <span className="custom-button__text">{children}</span>
    </button>
  );
};

