(function exposeGatewayAdapterRegistration() {
  const requiredMethods = ["getBalances", "deposit", "spend"];

  window.configureArcGateway = function configureArcGateway(adapter) {
    const missingMethod = requiredMethods.find(
      (method) => typeof adapter?.[method] !== "function",
    );

    if (missingMethod) {
      throw new Error(`Gateway adapter must implement ${missingMethod}().`);
    }

    window.arcGatewayAdapter = adapter;
    window.dispatchEvent(new CustomEvent("arcgatewayready"));
  };
})();
