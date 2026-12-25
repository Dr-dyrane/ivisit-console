import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { Toaster } from "./components/ui/sonner";
import { FeedbackProvider } from "./contexts/FeedbackContext";
import { FocusedRecordProvider } from "./contexts/FocusedRecordContext";
import { PageActionsProvider } from "./contexts/PageActionsContext";
import { PWAProvider } from "./contexts/PWAContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { queryClient } from "./lib/queryClient";
import { AppRoutes } from "./app/AppRoutes";
import "./App.css";
import consoleRelease from "./constants/consoleRelease.json";

const PWADebugTracker = () => (
	<div
		data-modal-chrome="true"
		data-console-build-version
		data-console-build-revision={process.env.REACT_APP_CONSOLE_BUILD_REVISION || "dev"}
		className="console-build-version pointer-events-none select-none"
		title="Console build version"
	>
		{process.env.REACT_APP_CONSOLE_BUILD_VERSION || ('v' + consoleRelease.version)}
	</div>
);

function App() {
	const showQueryDevtools = process.env.NODE_ENV === 'development' && process.env.REACT_APP_QUERY_DEVTOOLS === 'true';

	return (
		<QueryClientProvider client={queryClient}>
			<ErrorBoundary>
				<ThemeProvider>
					<PageActionsProvider>
						<PWAProvider>
							<FeedbackProvider>
								<FocusedRecordProvider>
									<Router>
										<AppRoutes />
										<Toaster position="top-right" richColors />
										<PWADebugTracker />
									</Router>
								</FocusedRecordProvider>
							</FeedbackProvider>
						</PWAProvider>
					</PageActionsProvider>
				</ThemeProvider>
			</ErrorBoundary>
			{showQueryDevtools && (
				<ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
			)}
		</QueryClientProvider>
	);
}

export default App;
