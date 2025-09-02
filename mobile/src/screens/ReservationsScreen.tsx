import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ReservationsScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Reservations</Text>
      <Text style={styles.subtitle}>Your booking history and upcoming stays</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});

export default ReservationsScreen;
