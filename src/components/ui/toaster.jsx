import {
	Toast,
	ToastClose,
	ToastDescription,
	ToastProvider,
	ToastTitle,
	ToastViewport,
} from '@/components/ui/toast';
import { useToast } from '@/components/ui/use-toast';
import React from 'react';

export function Toaster() {
	const { toasts } = useToast();
	const mostrarArriba = toasts.some((item) =>
		item.open !== false && typeof item.className === 'string' &&
		item.className.split(/\s+/).includes('seleccion-toast-exito')
	);

	return (
		<ToastProvider>
			{toasts.map(({ id, title, description, action, ...props }) => {
				return (
					<Toast key={id} {...props}>
						<div className="grid gap-1">
							{title && (
								<ToastTitle className="text-base font-bold text-gray-900">
									{title}
								</ToastTitle>
							)}
							{description && (
								<ToastDescription className="text-sm font-semibold text-gray-800">
									{description}
								</ToastDescription>
							)}
						</div>
						{action}
						<ToastClose />
					</Toast>
				);
			})}
			<ToastViewport
				style={mostrarArriba ? { top: 16, bottom: 'auto', right: 16, zIndex: 2147483647 } : undefined}
			/>
		</ToastProvider>
	);
}